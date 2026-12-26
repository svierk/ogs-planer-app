/**
 * Creates the images of the documentation and the file with the example school.
 * Run `npm run docs:screenshots` after changes to the interface; it needs Google Chrome.
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { connectApp, createSchool, startMainProcess, startServer } from './browser-app.mjs';
import { exampleSchool } from './example-school.mjs';
import { renderSpreadsheet } from './spreadsheet.mjs';

const output = fileURLToPath(new URL('../../docs/public/', import.meta.url));
const icon = fileURLToPath(new URL('../../build/icons/icon.svg', import.meta.url));
const fonts = fileURLToPath(new URL('../../src/assets/fonts/', import.meta.url));
const WINDOW = { width: 1280, height: 720 }; // as the window of the app, see main.js
const TALL = { width: 1280, height: 3200 }; // shows forms without scrolling

const { server, url } = await startServer();
const browser = await chromium.launch({ channel: 'chrome' });
const converter = await browser.newPage();

/** Playwright only creates PNG and JPEG files, WebP is much smaller. */
async function saveImage(name, png) {
  const base64 = await converter.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.9).split(',')[1];
  }, png.toString('base64'));
  writeFileSync(`${output}images/${name}.webp`, Buffer.from(base64, 'base64'));
}

async function openApp(main, options) {
  const context = await browser.newContext({ viewport: WINDOW, deviceScaleFactor: 2, locale: 'de-DE' });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  // Lists start with the current month
  await page.clock.setFixedTime(new Date('2026-09-07T09:00:00'));
  await connectApp(page, main, options);

  const open = async (path) => {
    await page.goto(url + path);
    // Dialogs without their background, and no messages in the images
    await page.addStyleTag({
      content: '.cdk-overlay-backdrop { background: #fff !important; } ogs-toaster { display: none; }',
    });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
  };
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  const shoot = async (name, target = page) => saveImage(name, await target.screenshot());
  /** The open dialog in full length. No field has the focus. */
  const shootDialog = async (name) => {
    await page.setViewportSize(TALL);
    await page.evaluate(() => document.activeElement.blur());
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await shoot(name, page.locator('mat-dialog-container'));
    await page.setViewportSize(WINDOW);
  };
  /** Runs `action`, which saves an Excel file, and shows its sheet. */
  const shootFile = async (name, action) => {
    const [download] = await Promise.all([page.waitForEvent('download'), action()]);
    const sheet = await context.newPage();
    await sheet.setContent(renderSpreadsheet(readFileSync(await download.path())));
    await shoot(name, sheet.locator('.sheet'));
    await sheet.close();
  };
  return { page, open, click, shoot, shootDialog, shootFile };
}

/** The row of the table that contains `text`, and its buttons in the order of the app. */
const row = (page, text) => page.getByRole('row').filter({ hasText: text });

async function shootPages(main) {
  const { open, shoot } = await openApp(main);
  for (const name of ['dashboard', 'children', 'classes', 'courses']) {
    await open(name);
    await shoot(name);
  }
}

async function shootForms(main) {
  const { page, open, shootDialog, shootFile } = await openApp(main);
  const openForm = async (path, text, button = 0) => {
    await open(path);
    await row(page, text).getByRole('button').nth(button).click();
  };
  await openForm('classes', 'Frau Hoffmann');
  await shootDialog('class-form');
  await openForm('courses', 'Fußball');
  await shootDialog('course-form');
  await openForm('children', 'Brinkmann', 1);
  await shootDialog('child-form');
  await openForm('children', 'Brinkmann');
  await shootDialog('activities');
  await shootFile('child-overview', () => openForm('children', 'Brinkmann', 2));
}

async function shootLists(main) {
  const { page, open, click, shootDialog, shootFile } = await openApp(main);
  const openList = async (list) => {
    await open('dashboard');
    await page.getByRole('heading', { name: list, exact: true }).click();
  };
  const shootList = async (name, list, choices = {}) => {
    await openList(list);
    for (const [field, option] of Object.entries(choices)) {
      await page.getByRole('combobox', { name: field }).click();
      await page.getByRole('option', { name: option, exact: true }).click();
    }
    await shootFile(name, () => click('Erstellen'));
  };
  await openList('Mittagessen');
  await shootDialog('list-dialog');
  await shootList('list-early-care', 'Frühbetreuung');
  await shootList('list-lunch', 'Mittagessen', { Klasse: '3a' });
  await shootList('list-homework', 'Hausaufgaben', { Klasse: '3a' });
  await shootList('list-course', 'Kurse', { Kurs: 'Fußball' });
  await shootList('list-pickup', 'Abholung', { Klasse: '3a' });
  await shootList('list-allergies', 'Allergien', { Klasse: '3a' });
}

/** The dialog as the Windows installer shows it, when there is a new version. */
async function shootUpdate(main) {
  const [major, minor] = main.version.split('.').map(Number);
  main.publish(`${major}.${minor + 1}.0`);
  const { page, open, shootDialog } = await openApp(main, { installable: true });
  await open('dashboard');
  await page.getByRole('button', { name: 'Update verfügbar' }).click();
  await shootDialog('update');
}

/** The picture that messengers and social networks show for a link to the documentation. */
async function shootSocialPreview() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
  const regular = data(`${fonts}roboto-v30-latin-regular.woff2`, 'font/woff2');
  const medium = data(`${fonts}roboto-v30-latin-500.woff2`, 'font/woff2');
  const logo = data(icon, 'image/svg+xml');
  const children = data(`${output}images/children.webp`, 'image/webp');
  await page.setContent(`<style>
      @font-face { font-family: Roboto; font-weight: 400; src: url(${regular}); }
      @font-face { font-family: Roboto; font-weight: 500; src: url(${medium}); }
      body { margin: 0; height: 640px; overflow: hidden; background: #3f51b5; color: #fff; font-family: Roboto; }
      div { position: absolute; left: 64px; top: 150px; width: 440px; }
      h1 { margin: 24px 0 16px; font-size: 56px; font-weight: 500; }
      p { margin: 0; font-size: 27px; line-height: 1.45; }
      .app { position: absolute; left: 556px; top: 84px; height: 600px; border-radius: 8px; box-shadow: 0 0 0 1px #21328e; }
    </style>
    <div><img src="${logo}" width="104" alt="">
      <h1>OGS Planer</h1><p>Den offenen Ganztag der Grundschule planen. Kostenlos und ohne Konto.</p></div>
    <img class="app" src="${children}" alt="">`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${output}images/social-preview.png` });
}

const main = startMainProcess();
try {
  createSchool(main, exampleSchool);
  main.electron.dialog.showSaveDialogSync = () => `${output}downloads/example-school.db`;
  await main.electron.ipcMain.invoke('exportDatabase');
  await Promise.all([shootPages(main), shootForms(main), shootLists(main)]);
  await Promise.all([shootUpdate(main), shootSocialPreview()]);
  copyFileSync(icon, `${output}images/logo.svg`);
} finally {
  main.close();
  await browser.close();
  server.close();
}
