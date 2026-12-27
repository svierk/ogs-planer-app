// The only connection between the user interface and the main process. The page
// itself has no access to Node.js or Electron: it can call exactly what is
// exposed here, and nothing but the channels listed below.
const { contextBridge, ipcRenderer } = require('electron');

const READ_CHANNELS = [
  'getChildren',
  'getClasses',
  'getClassSchedules',
  'getCourses',
  'getEarlyCare',
  'getLunch',
  'getHomework',
  'getChildCourses',
  'getPickup',
];

const WRITE_CHANNELS = [
  'createChild',
  'updateChild',
  'deleteChild',
  'createClass',
  'updateClass',
  'deleteClass',
  'createCourse',
  'updateCourse',
  'deleteCourse',
  'createEarlyCare',
  'updateEarlyCare',
  'createLunch',
  'updateLunch',
  'createHomework',
  'updateHomework',
  'createChildCourses',
  'updateChildCourses',
  'createPickup',
  'updatePickup',
];

function assertChannel(channels, channel) {
  if (!channels.includes(channel)) throw new Error(`Unknown channel: ${channel}`);
}

contextBridge.exposeInMainWorld('ogsPlaner', {
  send: (channel, data) => {
    assertChannel([...READ_CHANNELS, ...WRITE_CHANNELS], channel);
    ipcRenderer.send(channel, data);
  },
  on: (channel, listener) => {
    assertChannel(READ_CHANNELS, channel);
    ipcRenderer.on(channel, (_event, data) => listener(data));
  },
  exportDatabase: () => ipcRenderer.invoke('exportDatabase'),
  importDatabase: () => ipcRenderer.invoke('importDatabase'),
  getUpdateSettings: () => ipcRenderer.invoke('getUpdateSettings'),
  setAutomaticUpdates: (automatic) => ipcRenderer.invoke('setAutomaticUpdates', automatic),
  findUpdate: () => ipcRenderer.invoke('findUpdate'),
  installUpdate: () => ipcRenderer.invoke('installUpdate'),
  restartForUpdate: () => ipcRenderer.invoke('restartForUpdate'),
  openDownloadPage: () => ipcRenderer.invoke('openDownloadPage'),
  openDocumentation: () => ipcRenderer.invoke('openDocumentation'),
});
