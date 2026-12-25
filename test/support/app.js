const { EventEmitter } = require('node:events');
const { registerHooks } = require('node:module');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '../..');
const MODELS = path.join('dist', 'ogs-planer-app', 'browser', 'assets');

let electron;

// main.js runs unchanged: it gets the fake below instead of Electron, and the
// database layer from the sources, so no build is needed.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'electron') return { url: pathToFileURL(__filename).href, shortCircuit: true };
    return nextResolve(path.normalize(specifier).includes(MODELS) ? toSources(specifier) : specifier, context);
  },
});

function toSources(specifier) {
  return path.normalize(specifier).replace(MODELS, path.join('src', 'assets'));
}

function fakeElectron(userData, { isOnlyInstance = true } = {}) {
  const calls = [];
  const record =
    (name, result) =>
    (...args) => {
      calls.push([name, ...args]);
      return result;
    };

  class BrowserWindow {
    constructor(options) {
      this.options = options;
      this.webContents = Object.assign(new EventEmitter(), {
        sent: [],
        send: (channel, data) => this.webContents.sent.push([channel, data]),
        setWindowOpenHandler: (handler) => (this.openHandler = handler),
        session: { setPermissionRequestHandler: (handler) => (this.permissionHandler = handler) },
      });
      this.loadFile = record('loadFile');
      this.isMinimized = () => true;
      this.restore = record('restore');
      this.focus = record('focus');
      electron.windows.push(this);
    }
  }

  const handlers = new Map();
  return {
    calls,
    called: (name) => calls.filter(([called]) => called === name).map(([, ...args]) => args),
    windows: [],
    BrowserWindow,
    app: Object.assign(new EventEmitter(), {
      getPath: (name) => (name === 'userData' ? userData : path.join(userData, name)),
      getVersion: () => '2.3.0',
      requestSingleInstanceLock: () => isOnlyInstance,
      quit: record('quit'),
      relaunch: record('relaunch'),
      exit: record('exit'),
    }),
    // The answers of the user are set by the tests.
    dialog: {
      showErrorBox: record('showErrorBox'),
      showSaveDialogSync: record('showSaveDialogSync'),
      showOpenDialogSync: record('showOpenDialogSync'),
      showMessageBoxSync: record('showMessageBoxSync', 0),
    },
    ipcMain: Object.assign(new EventEmitter(), {
      handle: (channel, handler) => handlers.set(channel, handler),
      invoke: (channel, ...args) => handlers.get(channel)({}, ...args),
    }),
    // Tests must not depend on the network: without an answer set by a test, the
    // app is offline.
    net: { fetch: () => Promise.reject(new Error('offline')) },
    shell: { openExternal: record('openExternal') },
    autoUpdater: Object.assign(new EventEmitter(), {
      setFeedURL: record('setFeedURL'),
      checkForUpdates: record('checkForUpdates'),
      quitAndInstall: record('quitAndInstall'),
    }),
  };
}

/** Starts main.js with its own copy of all modules and the data in `userData`. */
exports.startApp = (userData, options) => {
  for (const file of Object.keys(require.cache)) {
    if (file === path.join(ROOT, 'main.js') || file.startsWith(path.join(ROOT, 'src'))) delete require.cache[file];
  }
  electron = fakeElectron(userData, options);
  for (const name of ['app', 'autoUpdater', 'BrowserWindow', 'dialog', 'ipcMain', 'net', 'shell'])
    exports[name] = electron[name];

  require(path.join(ROOT, 'main.js'));
  if (options?.isOnlyInstance !== false) electron.app.emit('ready');

  const send = (channel, data) => {
    electron.ipcMain.emit(channel, {}, data);
    return electron.windows[0].webContents.sent.at(-1);
  };
  return {
    electron,
    window: electron.windows[0],
    send,
    /** Requests data the way the page does and returns the answer. */
    read: (channel) => {
      const [answered, data] = send(channel);
      if (answered !== channel) throw new Error(`No answer to ${channel}`);
      return data;
    },
    close: () => require(path.join(ROOT, 'src/assets/models/dbmgr')).db.close(),
  };
};
