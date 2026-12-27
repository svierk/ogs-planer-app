const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { afterEach, beforeEach, describe, it } = require('node:test');
const { setTimeout: wait } = require('node:timers/promises');
const Database = require('better-sqlite3');
const { startApp } = require('./support/app');

const SEED = path.join(__dirname, '../src/assets/db/mysqlite.db');

let userData;
let database;
let app;

beforeEach(() => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'ogs-planer-test-'));
  database = path.join(userData, 'mysqlite.db');
});
afterEach(() => {
  app?.close();
  app = undefined;
  fs.rmSync(userData, { recursive: true });
});

const backups = () => {
  const directory = path.join(userData, 'backups');
  return fs.existsSync(directory) ? fs.readdirSync(directory) : [];
};
const firstNames = (file) => {
  const db = new Database(file, { readonly: true });
  const names = db.prepare('SELECT firstName FROM children').pluck().all();
  db.close();
  return names;
};

describe('start', () => {
  it('creates the database in the user data directory', () => {
    app = startApp(userData);

    assert.equal(fs.existsSync(database), true);
    assert.deepEqual(app.read('getChildren'), []);
    assert.deepEqual(backups(), []);
  });

  it('keeps existing data', () => {
    app = startApp(userData);
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
    app.close();

    app = startApp(userData);

    assert.equal(app.read('getChildren')[0].firstName, 'Ada');
    assert.deepEqual(backups(), []);
  });

  it('backs up the data of an older version before upgrading it', () => {
    fs.copyFileSync(SEED, database);

    app = startApp(userData);

    assert.equal(backups().length, 1);
    assert.deepEqual(fs.readFileSync(path.join(userData, 'backups', backups()[0])), fs.readFileSync(SEED));
    assert.deepEqual(app.read('getClassSchedules'), []);
  });

  it('reports a damaged database and quits without touching it', () => {
    fs.writeFileSync(database, 'damaged');

    const { electron } = startApp(userData);

    assert.equal(electron.called('showErrorBox').length, 1);
    assert.equal(electron.called('quit').length, 1);
    assert.equal(electron.windows.length, 0);
    assert.equal(fs.readFileSync(database, 'utf8'), 'damaged');
  });

  it('leaves a second instance without a window', () => {
    const { electron } = startApp(userData, { isOnlyInstance: false });

    assert.equal(electron.called('quit').length, 1);
    assert.equal(electron.windows.length, 0);
    assert.equal(fs.existsSync(database), false);
  });

  it('shows the existing window when the app is started again', () => {
    app = startApp(userData);

    app.electron.app.emit('second-instance');

    assert.equal(app.electron.called('restore').length, 1);
    assert.equal(app.electron.called('focus').length, 1);
  });
});

describe('window', () => {
  beforeEach(() => {
    app = startApp(userData);
  });

  it('isolates the page from Node.js', () => {
    const { nodeIntegration, contextIsolation, sandbox, preload } = app.window.options.webPreferences;

    assert.deepEqual(
      { nodeIntegration, contextIsolation, sandbox },
      {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      }
    );
    assert.equal(fs.existsSync(preload), true);
  });

  it('allows neither navigation nor new windows nor permissions', () => {
    let prevented = false;
    app.window.webContents.emit('will-navigate', { preventDefault: () => (prevented = true) });
    let granted;
    app.window.permissionHandler(null, 'media', (value) => (granted = value));

    assert.equal(prevented, true);
    assert.deepEqual(app.window.openHandler(), { action: 'deny' });
    assert.equal(granted, false);
  });
});

describe('export', () => {
  beforeEach(() => {
    app = startApp(userData);
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
  });

  it('copies the database to the chosen file', () => {
    const target = path.join(userData, 'export.db');
    app.electron.dialog.showSaveDialogSync = () => target;

    assert.equal(app.electron.ipcMain.invoke('exportDatabase'), target);
    assert.deepEqual(firstNames(target), ['Ada']);
  });

  it('does nothing when the user cancels', () => {
    assert.equal(app.electron.ipcMain.invoke('exportDatabase'), '');
  });

  it('refuses to overwrite the database in use', () => {
    app.electron.dialog.showSaveDialogSync = () => database;

    assert.throws(() => app.electron.ipcMain.invoke('exportDatabase'), /cannot be its own backup/);
    assert.equal(app.read('getChildren').length, 1);
  });
});

describe('import', () => {
  const CANCEL = 0;
  const CONFIRM = 1;
  let source;
  let answer;
  let shown;

  beforeEach(() => {
    source = path.join(userData, 'source.db');
    fs.copyFileSync(SEED, source);
    const db = new Database(source);
    db.exec("INSERT INTO children (firstName, lastName) VALUES ('Bo', 'Test')");
    db.close();

    answer = CONFIRM;
    shown = [];
    app = startApp(userData);
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
    app.electron.dialog.showOpenDialogSync = () => [source];
    app.electron.dialog.showMessageBoxSync = (_window, options) => {
      shown.push(options.detail);
      return answer;
    };
  });

  const assertUnchanged = () => {
    assert.deepEqual(firstNames(database), ['Ada']);
    assert.deepEqual(backups(), []);
    assert.equal(fs.existsSync(`${database}.import`), false);
    assert.equal(app.electron.called('relaunch').length, 0);
  };

  it('backs up the current data, replaces it and restarts', () => {
    app.electron.ipcMain.invoke('importDatabase');

    assert.match(shown[0], /1 Schüler, 0 Klassen und 0 Kurse/);
    assert.deepEqual(firstNames(database), ['Bo']);
    assert.deepEqual(
      backups().map((name) => firstNames(path.join(userData, 'backups', name))),
      [['Ada']]
    );
    assert.equal(app.electron.called('relaunch').length, 1);
    assert.deepEqual(app.electron.called('exit'), [[0]]);
  });

  it('changes nothing when no file is chosen', () => {
    app.electron.dialog.showOpenDialogSync = () => undefined;

    assert.equal(app.electron.ipcMain.invoke('importDatabase'), '');
    assertUnchanged();
  });

  it('changes nothing when the user does not confirm', () => {
    answer = CANCEL;

    assert.equal(app.electron.ipcMain.invoke('importDatabase'), '');
    assert.equal(shown.length, 1);
    assertUnchanged();
  });

  it('rejects an invalid file without asking', () => {
    fs.writeFileSync(source, 'damaged');

    assert.equal(app.electron.ipcMain.invoke('importDatabase'), 'invalid');
    assert.equal(shown.length, 0);
    assertUnchanged();
  });

  it('changes nothing when the backup fails', () => {
    fs.writeFileSync(path.join(userData, 'backups'), 'a file in the place of the directory');

    assert.throws(() => app.electron.ipcMain.invoke('importDatabase'));
    fs.rmSync(path.join(userData, 'backups'));
    assertUnchanged();
  });

  it('restarts with the previous data when the file cannot be replaced', (t) => {
    t.mock.method(fs, 'renameSync', () => {
      throw new Error('locked');
    });

    app.electron.ipcMain.invoke('importDatabase');

    assert.equal(app.electron.called('showErrorBox').length, 1);
    assert.deepEqual(firstNames(database), ['Ada']);
    assert.equal(app.electron.called('relaunch').length, 1);
  });
});

describe('updates', () => {
  const invoke = (...args) => app.electron.ipcMain.invoke(...args);

  beforeEach(() => {
    app = startApp(userData);
  });

  it('are looked for automatically until the user turns that off', () => {
    assert.deepEqual(invoke('getUpdateSettings'), {
      version: '2.3.0',
      automatic: true,
      installable: false,
    });

    invoke('setAutomaticUpdates', false);
    app.close();
    app = startApp(userData);

    assert.equal(invoke('getUpdateSettings').automatic, false);
  });

  it('are found through the network of Electron', async () => {
    app.electron.net.fetch = async () => Response.json({ tag_name: 'v2.4.0' });

    assert.equal(await invoke('findUpdate'), '2.4.0');
  });

  it('report a missing connection', async () => {
    await assert.rejects(invoke('findUpdate'), /offline/);
  });

  it('are installed once, after a backup', async () => {
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
    const { autoUpdater } = app.electron;
    let backupsBefore;
    autoUpdater.checkForUpdates = () => (backupsBefore = backups());

    const installations = [invoke('installUpdate'), invoke('installUpdate')];
    autoUpdater.emit('update-downloaded');
    await Promise.all(installations);

    assert.equal(backupsBefore.length, 1);
    assert.deepEqual(firstNames(path.join(userData, 'backups', backupsBefore[0])), ['Ada']);
    assert.equal(app.electron.called('setFeedURL').length, 1);

    invoke('restartForUpdate');
    assert.equal(app.electron.called('quitAndInstall').length, 1);
  });

  it('are not installed without a backup', async () => {
    fs.writeFileSync(path.join(userData, 'backups'), 'not a directory');

    await assert.rejects(invoke('installUpdate'));

    assert.equal(app.electron.called('checkForUpdates').length, 0);
  });

  it('can be installed again after a failure', async () => {
    const { autoUpdater } = app.electron;
    const failed = invoke('installUpdate');
    autoUpdater.emit('error', new Error('no connection'));
    await assert.rejects(failed, /no connection/);

    // Backups are named after the time in milliseconds and never overwrite each
    // other. No user is as fast as this test.
    await wait(10);
    const succeeded = invoke('installUpdate');
    autoUpdater.emit('update-downloaded');
    await succeeded;
  });

  it('open only the download page of the app', () => {
    invoke('openDownloadPage', 'https://example.com');

    assert.deepEqual(app.electron.called('openExternal'), [
      ['https://github.com/svierk/ogs-planer-app/releases/latest'],
    ]);
  });
});

describe('documentation', () => {
  it('opens only the documentation of the app', () => {
    app = startApp(userData);

    app.electron.ipcMain.invoke('openDocumentation', 'https://example.com');

    assert.deepEqual(app.electron.called('openExternal'), [['https://svierk.github.io/ogs-planer-app/']]);
  });
});
