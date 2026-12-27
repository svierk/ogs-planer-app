const { app, autoUpdater, BrowserWindow, dialog, ipcMain, net, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const basePath = 'dist/ogs-planer-app/browser/assets/models';

// Windows only: the Squirrel installer starts the app with --squirrel-install,
// --squirrel-updated, --squirrel-obsolete or --squirrel-uninstall to let it
// create and remove its shortcuts. Those runs must not open a window - without
// this guard a real app window flashes up during install and uninstall. They must
// not count as a second instance either: while an update is installed, the app is
// still running and would push its window to the front.
const isInstallerRun = require('electron-squirrel-startup');

let win;

// Opens the database and, after an update, brings it to the current schema. That
// happens in a transaction, so on failure nothing has been changed - but the
// app must not go on and pretend that there is no data.
function openDatabase() {
  try {
    require(path.join(__dirname, `${basePath}/dbmgr`));
    return true;
  } catch (error) {
    dialog.showErrorBox(
      'Datenbank konnte nicht geöffnet werden',
      `Die erfassten Daten wurden nicht verändert. Sie liegen im Ordner:\n${app.getPath('userData')}\n\n${error.message}`
    );
    return false;
  }
}

function onReady() {
  if (!openDatabase()) {
    app.quit();
    return;
  }

  win = new BrowserWindow({
    width: 1280,
    height: 720,
    webPreferences: {
      // The page only gets what preload.js exposes. These are Electron's
      // defaults; they are spelled out because the data depends on them.
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  // The app consists of a single local page and never needs to leave it, open
  // another window or use a device.
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));

  void win.loadFile(path.join(__dirname, 'dist/ogs-planer-app/browser/index.html'));

  // include following line to open the chrome dev tools on app start
  // win.webContents.openDevTools();
}

// Nothing stops a Windows user from double-clicking the shortcut twice, and a
// second instance would open its own SQLite handle on the same database file.
// Keep one instance and surface the existing window instead.
if (!isInstallerRun && app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on('ready', onReady);
} else {
  app.quit();
}

// ##### DATABASE BACKUP #####

// The live database no longer sits inside the app directory (see dbmgr.js), so
// it can't be handed out with a plain <a href="assets/db/..."> link any more -
// that link would have exported the empty seed. Copy the real file instead.
//
// A plain file copy is safe here: the database runs in SQLite's default
// rollback-journal mode, so the .db file is complete between transactions.
ipcMain.handle('exportDatabase', () => {
  const dbmgr = require(path.join(__dirname, `${basePath}/dbmgr`));
  const target = dialog.showSaveDialogSync(win, {
    title: 'Datenbank exportieren',
    defaultPath: path.join(
      app.getPath('documents'),
      `ogs-planer-datenbank-${new Date().toISOString().slice(0, 10)}.db`
    ),
    filters: [{ name: 'SQLite Datenbank', extensions: ['db'] }],
    properties: ['createDirectory', 'showOverwriteConfirmation'],
  });

  if (!target) return '';
  if (path.resolve(target) === dbmgr.dbPath) throw new Error('The live database cannot be its own backup');

  fs.copyFileSync(dbmgr.dbPath, target);
  return target;
});

// Counterpart to the export: lets a user move their data onto a new machine, and
// - importantly - recover it after updating from a version that still kept the
// database inside the app directory, where every update discarded it.
//
// The live database is only touched in the very last step: the file is first
// copied next to it, checked and upgraded there. Before the copy takes over, the
// current data is backed up.
ipcMain.handle('importDatabase', () => {
  const selection = dialog.showOpenDialogSync(win, {
    title: 'Datenbank importieren',
    filters: [{ name: 'SQLite Datenbank', extensions: ['db'] }],
    properties: ['openFile'],
  });
  const source = selection?.[0];

  if (!source) return '';

  const dbmgr = require(path.join(__dirname, `${basePath}/dbmgr`));
  const { InvalidDatabaseError, createBackup, stageImport } = require(path.join(__dirname, `${basePath}/backup`));
  const staged = `${dbmgr.dbPath}.import`;

  let content;
  try {
    content = stageImport(source, staged);
  } catch (error) {
    if (error instanceof InvalidDatabaseError) return 'invalid';
    throw error;
  }

  const confirmed = dialog.showMessageBoxSync(win, {
    type: 'warning',
    buttons: ['Abbrechen', 'Importieren'],
    defaultId: 0,
    cancelId: 0,
    title: 'Datenbank importieren',
    message: 'Die aktuelle Datenbank wird vollständig ersetzt.',
    detail:
      `Die gewählte Datei enthält ${content.children} Schüler, ${content.classes} Klassen und ${content.courses} Kurse.\n\n` +
      `Die aktuellen Daten werden vorher gesichert, im Ordner:\n${dbmgr.backupDir}\n\n` +
      'Die App startet anschließend neu.',
  });

  if (confirmed !== 1) {
    fs.rmSync(staged, { force: true });
    return '';
  }

  try {
    createBackup(dbmgr.dbPath, dbmgr.backupDir);
  } catch (error) {
    fs.rmSync(staged, { force: true });
    throw error;
  }

  // Release the handle before the file underneath it is replaced, then restart
  // so every model picks up the imported database. Renaming is all or nothing:
  // if it fails, the app comes back up with the previous data.
  dbmgr.db.close();
  try {
    fs.renameSync(staged, dbmgr.dbPath);
  } catch (error) {
    dialog.showErrorBox('Import fehlgeschlagen', `Die bisherigen Daten sind unverändert.\n\n${error.message}`);
  }

  app.relaunch();
  app.exit(0);
});

// ##### UPDATES #####

// The page has no access to the network, its content security policy does not
// allow it. The main process asks GitHub instead, with Electron's own fetch: that
// one uses the proxy of the operating system, which many schools rely on.

const loadUpdates = () => require(path.join(__dirname, `${basePath}/updates`));
const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');

ipcMain.handle('getUpdateSettings', () => ({
  version: app.getVersion(),
  automatic: loadUpdates().isAutomatic(settingsPath()),
  installable: loadUpdates().isInstallable(process.platform, process.execPath),
}));

ipcMain.handle('setAutomaticUpdates', (_event, automatic) => {
  loadUpdates().setAutomatic(settingsPath(), automatic === true);
});

ipcMain.handle('findUpdate', () =>
  loadUpdates().findUpdate((url, options) => net.fetch(url, options), app.getVersion())
);

// Windows installer only. The new version is placed next to the running one and
// used from the next start on, so the user can keep working in the meantime. The
// backup comes first: if it fails, nothing is installed.
let installation;
ipcMain.handle('installUpdate', () => {
  installation ??= (async () => {
    const dbmgr = require(path.join(__dirname, `${basePath}/dbmgr`));
    const { createBackup } = require(path.join(__dirname, `${basePath}/backup`));
    createBackup(dbmgr.dbPath, dbmgr.backupDir);
    await loadUpdates().installUpdate(autoUpdater);
  })().finally(() => (installation = undefined));
  return installation;
});

ipcMain.handle('restartForUpdate', () => autoUpdater.quitAndInstall());

// The address is fixed here, so the page cannot open anything else.
ipcMain.handle('openDownloadPage', () => shell.openExternal(loadUpdates().DOWNLOAD_URL));

// ##### DOCUMENTATION #####

// Opens in the browser. The address is fixed here for the same reason.
ipcMain.handle('openDocumentation', () => shell.openExternal('https://svierk.github.io/ogs-planer-app/'));

// ##### CHILDREN DB ACTIONS #####

ipcMain.on('getChildren', () => {
  const children = require(path.join(__dirname, `${basePath}/children`));
  win.webContents.send('getChildren', children.getChildren());
});

ipcMain.on('createChild', (event, child) => {
  const children = require(path.join(__dirname, `${basePath}/children`));
  children.createChild(child);
});

ipcMain.on('updateChild', (event, child) => {
  const children = require(path.join(__dirname, `${basePath}/children`));
  children.updateChild(child);
});

ipcMain.on('deleteChild', (event, id) => {
  const children = require(path.join(__dirname, `${basePath}/children`));
  children.deleteChild(id);
});

// ##### CLASSES DB ACTIONS #####

ipcMain.on('getClasses', () => {
  const classes = require(path.join(__dirname, `${basePath}/classes`));
  win.webContents.send('getClasses', classes.getClasses());
});

ipcMain.on('createClass', (event, classItem) => {
  const classes = require(path.join(__dirname, `${basePath}/classes`));
  classes.createClass(classItem);
});

ipcMain.on('updateClass', (event, classItem) => {
  const classes = require(path.join(__dirname, `${basePath}/classes`));
  classes.updateClass(classItem);
});

ipcMain.on('deleteClass', (event, id) => {
  const classes = require(path.join(__dirname, `${basePath}/classes`));
  classes.deleteClass(id);
});

// ##### CLASS SCHEDULE DB ACTIONS #####

ipcMain.on('getClassSchedules', () => {
  const classSchedule = require(path.join(__dirname, `${basePath}/class-schedule`));
  win.webContents.send('getClassSchedules', classSchedule.getClassSchedules());
});

// ##### COURSES DB ACTIONS #####

ipcMain.on('getCourses', () => {
  const courses = require(path.join(__dirname, `${basePath}/courses`));
  win.webContents.send('getCourses', courses.getCourses());
});

ipcMain.on('createCourse', (event, course) => {
  const courses = require(path.join(__dirname, `${basePath}/courses`));
  courses.createCourse(course);
});

ipcMain.on('updateCourse', (event, course) => {
  const courses = require(path.join(__dirname, `${basePath}/courses`));
  courses.updateCourse(course);
});

ipcMain.on('deleteCourse', (event, id) => {
  const courses = require(path.join(__dirname, `${basePath}/courses`));
  courses.deleteCourse(id);
});

// ##### EARLY CARE DB ACTIONS #####

ipcMain.on('getEarlyCare', () => {
  const earlyCare = require(path.join(__dirname, `${basePath}/early-care`));
  win.webContents.send('getEarlyCare', earlyCare.getEarlyCare());
});

ipcMain.on('createEarlyCare', (event, items) => {
  const earlyCare = require(path.join(__dirname, `${basePath}/early-care`));
  earlyCare.createEarlyCare(items);
});

ipcMain.on('updateEarlyCare', (event, items) => {
  const earlyCare = require(path.join(__dirname, `${basePath}/early-care`));
  earlyCare.updateEarlyCare(items);
});

// ##### LUNCH DB ACTIONS #####

ipcMain.on('getLunch', () => {
  const lunch = require(path.join(__dirname, `${basePath}/lunch`));
  win.webContents.send('getLunch', lunch.getLunch());
});

ipcMain.on('createLunch', (event, items) => {
  const lunch = require(path.join(__dirname, `${basePath}/lunch`));
  lunch.createLunch(items);
});

ipcMain.on('updateLunch', (event, items) => {
  const lunch = require(path.join(__dirname, `${basePath}/lunch`));
  lunch.updateLunch(items);
});

// ##### HOMEWORK DB ACTIONS #####

ipcMain.on('getHomework', () => {
  const homework = require(path.join(__dirname, `${basePath}/homework`));
  win.webContents.send('getHomework', homework.getHomework());
});

ipcMain.on('createHomework', (event, items) => {
  const homework = require(path.join(__dirname, `${basePath}/homework`));
  homework.createHomework(items);
});

ipcMain.on('updateHomework', (event, items) => {
  const homework = require(path.join(__dirname, `${basePath}/homework`));
  homework.updateHomework(items);
});

// ##### CHILD COURSES DB ACTIONS #####

ipcMain.on('getChildCourses', () => {
  const childCourse = require(path.join(__dirname, `${basePath}/child-courses`));
  win.webContents.send('getChildCourses', childCourse.getChildCourses());
});

ipcMain.on('createChildCourses', (event, courses) => {
  const childCourses = require(path.join(__dirname, `${basePath}/child-courses`));
  childCourses.createChildCourses(courses);
});

ipcMain.on('updateChildCourses', (event, courses) => {
  const childCourses = require(path.join(__dirname, `${basePath}/child-courses`));
  childCourses.updateChildCourses(courses);
});

// ##### PICKUP DB ACTIONS #####

ipcMain.on('getPickup', () => {
  const pickup = require(path.join(__dirname, `${basePath}/pickup`));
  win.webContents.send('getPickup', pickup.getPickup());
});

ipcMain.on('createPickup', (event, items) => {
  const pickup = require(path.join(__dirname, `${basePath}/pickup`));
  pickup.createPickup(items);
});

ipcMain.on('updatePickup', (event, items) => {
  const pickup = require(path.join(__dirname, `${basePath}/pickup`));
  pickup.updatePickup(items);
});
