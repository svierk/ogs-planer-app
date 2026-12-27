/**
 * Runs the app in a browser without Electron, for the screenshots of the documentation.
 *
 * The page is the Angular build in dist/. What it asks the main process for is answered by the
 * real main.js, which the harness of the tests starts with a fake Electron. The database is in a
 * temporary folder: the data of an installed app is never read or changed.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../../', import.meta.url));
const build = join(root, 'dist/ogs-planer-app/browser');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));

const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** Serves the build. Close it with `server.close()`. */
export async function startServer() {
  // Only the files of the build can be requested: a request never becomes a path on the disk
  const files = new Map(
    readdirSync(build, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((file) => [file.slice(build.length).replaceAll(sep, '/'), file])
  );
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    // The routes of the app are no files, all of them are answered with the page
    const file = files.get(extname(path) ? path : '/index.html');
    if (file) {
      response
        .writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
        .end(readFileSync(file));
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

/**
 * Starts the main process with an empty database. Only one can run at a time.
 *
 * The search for updates finds the installed version, until `publish` names another one.
 */
export function startMainProcess() {
  const userData = mkdtempSync(join(tmpdir(), 'ogs-planer-docs-'));
  const app = require('../../test/support/app.js').startApp(userData);
  app.electron.app.getVersion = () => version;
  const publish = (latest) =>
    (app.electron.net.fetch = async () => ({ ok: true, json: async () => ({ tag_name: `v${latest}` }) }));
  publish(version);
  return {
    ...app,
    version,
    publish,
    close: () => {
      app.close();
      rmSync(userData, { recursive: true, force: true });
    },
  };
}

/**
 * Prepares a Playwright page: every `goto` afterwards finds a working app. It gets the same
 * functions as from preload.js. `installable` tells whether the app can install updates itself,
 * which only the Windows installer can.
 */
export async function connectApp(page, main, { installable = false } = {}) {
  await page.exposeFunction('sendToMain', (channel, data) => {
    const { sent } = main.window.webContents;
    const before = sent.length;
    main.electron.ipcMain.emit(channel, {}, data);
    return sent.slice(before);
  });
  await page.exposeFunction('invokeMain', async (channel, ...args) => {
    const result = await main.electron.ipcMain.invoke(channel, ...args);
    return channel === 'getUpdateSettings' ? { ...result, installable } : result;
  });
  await page.addInitScript(() => {
    const listeners = {};
    const invoke =
      (channel) =>
      (...args) =>
        window.invokeMain(channel, ...args);
    window.ogsPlaner = {
      send: async (channel, data) => {
        for (const [answered, answer] of await window.sendToMain(channel, data)) listeners[answered]?.(answer);
      },
      on: (channel, listener) => (listeners[channel] = listener),
      exportDatabase: invoke('exportDatabase'),
      importDatabase: invoke('importDatabase'),
      getUpdateSettings: invoke('getUpdateSettings'),
      setAutomaticUpdates: invoke('setAutomaticUpdates'),
      findUpdate: invoke('findUpdate'),
      installUpdate: invoke('installUpdate'),
      restartForUpdate: invoke('restartForUpdate'),
      openDownloadPage: invoke('openDownloadPage'),
      openDocumentation: invoke('openDocumentation'),
    };
  });
}

const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];

/** Creates the example school through the main process, like the forms of the app do. */
export function createSchool(main, { classes, courses, children }) {
  for (const { name, teacher, lunch } of classes) {
    const schedule = DAYS.map((day, index) => ({ day, lunchTime: lunch[index][0], homeworkTime: lunch[index][1] }));
    main.send('createClass', { name, teacher, schedule });
  }
  for (const course of courses) main.send('createCourse', course);

  const idOf = (channel, name) => main.read(channel).find((item) => item.name === name).id;
  for (const { className, courses: names, week, ...child } of children) {
    main.send('createChild', { ...child, classId: idOf('getClasses', className) });
    const childId = main.read('getChildren').at(-1).id;
    const perDay = (toItem) => DAYS.map((day, index) => ({ childId, day, ...toItem(week[index]) }));
    main.send(
      'createEarlyCare',
      perDay(({ early, earlyNote }) => ({
        participation: early ? 1 : 0,
        start: early || '1. Stunde',
        note: earlyNote,
      }))
    );
    main.send(
      'createLunch',
      perDay(({ lunch, lunchNote }) => ({ participation: lunch ? 1 : 0, note: lunchNote }))
    );
    main.send(
      'createHomework',
      perDay(({ homework, homeworkNote }) => ({ participation: homework ? 1 : 0, note: homeworkNote }))
    );
    main.send(
      'createPickup',
      perDay(({ pickup, alone, pickupNote }) => ({
        pickupTime: pickup,
        pickupType: alone ? 'Alleine losschicken' : 'Wird abgeholt',
        note: pickupNote,
      }))
    );
    main.send(
      'createChildCourses',
      names.map((name) => ({ childId, courseId: idOf('getCourses', name) }))
    );
  }
}
