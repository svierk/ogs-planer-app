import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitepress';
import llmstxt from 'vitepress-plugin-llms';
import { absolutizeFile } from '../../scripts/docs/llms-links.mjs';

const title = 'OGS Planer';
const description =
  'Kostenlose Desktop-App für den offenen Ganztag an Grundschulen: Kinder, Klassen und Kurse eintragen, Listen für Betreuung, Mittagessen und Abholung als Excel-Datei erstellen.';
const siteUrl = 'https://svierk.github.io/ogs-planer-app/';
const base = '/ogs-planer-app/';
const repo = 'https://github.com/svierk/ogs-planer-app';
const repoBlob = `${repo}/blob/main/`;

export default defineConfig({
  title,
  description,
  lang: 'de-DE',
  base,
  cleanUrls: true,
  lastUpdated: true,
  // Head links are not base-adjusted, so they include the base prefix.
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}images/logo.svg` }],
    ['meta', { name: 'theme-color', content: '#3f51b5' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:locale', content: 'de_DE' }],
    ['meta', { property: 'og:url', content: siteUrl }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:image', content: `${siteUrl}images/social-preview.png` }],
    ['meta', { property: 'og:image:width', content: '1280' }],
    ['meta', { property: 'og:image:height', content: '640' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],
  vite: {
    // llms.txt (an index of the site), llms-full.txt (every page in one file) and a Markdown copy
    // of each page, for AI assistants that answer questions about the app. The `domain` option is
    // left out on purpose: it mangles links under a base path, buildEnd makes them absolute.
    plugins: [llmstxt()],
  },
  markdown: {
    container: {
      tipLabel: 'Tipp',
      warningLabel: 'Achtung',
      dangerLabel: 'Achtung',
      infoLabel: 'Hinweis',
      detailsLabel: 'Details',
    },
    config: (md) => {
      // custom.css stretches tables to the content width, which drops the horizontal scrolling of
      // the default theme. Each table gets its own scroll container, so that a wide one does not
      // widen the page on a phone; tabindex keeps it scrollable by keyboard.
      md.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0"><table>\n';
      md.renderer.rules.table_close = () => '</table>\n</div>\n';

      // Screenshots of the whole app, marked with {.window}, are shown in a window (AppWindow.vue)
      const renderImage = md.renderer.rules.image!;
      md.renderer.rules.image = (tokens, index, ...rest) => {
        const image = renderImage(tokens, index, ...rest);
        const isWindow = tokens[index].attrGet('class')?.split(' ').includes('window');
        return isWindow ? `<AppWindow>${image}</AppWindow>` : image;
      };
    },
  },
  // The Markdown copies are read on their own, so their links have to be absolute.
  buildEnd({ outDir, srcDir }) {
    const isFile = (path: string) => existsSync(join(srcDir, path));
    for (const file of readdirSync(outDir, { recursive: true }) as string[]) {
      if (!/\.md$|^llms-full\.txt$/.test(file)) continue;
      const path = join(outDir, file);
      const urls = { base, isFile, siteUrl, repoBlob };
      writeFileSync(path, absolutizeFile(readFileSync(path, 'utf-8'), urls));
    }
    const index = join(outDir, 'llms.txt');
    writeFileSync(index, readFileSync(index, 'utf-8').replaceAll(`](${base}`, `](${siteUrl}`));
  },
  themeConfig: {
    logo: '/images/logo.svg',
    nav: [
      { text: 'Erste Schritte', link: '/quick-start', activeMatch: '^/(quick-start|example-school)' },
      { text: 'Daten erfassen', link: '/records/', activeMatch: '^/(records/|new-school-year)' },
      { text: 'Listen', link: '/lists/', activeMatch: '^/lists/' },
      { text: 'Download', link: '/installation', activeMatch: '^/installation' },
    ],
    sidebar: [
      {
        text: 'Einstieg',
        items: [
          { text: 'Installation', link: '/installation' },
          { text: 'Die erste Liste', link: '/quick-start' },
          { text: 'Beispielschule', link: '/example-school' },
        ],
      },
      {
        text: 'Daten erfassen',
        items: [
          { text: 'Überblick', link: '/records/' },
          { text: 'Klassen', link: '/records/classes' },
          { text: 'Kurse', link: '/records/courses' },
          { text: 'Schüler', link: '/records/children' },
          { text: 'Aktivitäten', link: '/records/activities' },
          { text: 'Schuljahreswechsel', link: '/new-school-year' },
        ],
      },
      {
        text: 'Listen',
        items: [
          { text: 'Listen erstellen', link: '/lists/' },
          { text: 'Kontakte und Allergien', link: '/lists/information' },
          { text: 'Wochenübersicht', link: '/lists/child-overview' },
        ],
      },
      {
        text: 'Daten und Hilfe',
        items: [
          { text: 'Datenschutz und Sicherung', link: '/data' },
          { text: 'Updates', link: '/updates' },
          { text: 'Fragen und Meldungen', link: '/troubleshooting' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: repo }],
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Suchen', buttonAriaLabel: 'Suchen' },
          modal: {
            displayDetails: 'Details anzeigen',
            resetButtonTitle: 'Suche zurücksetzen',
            backButtonTitle: 'Suche schließen',
            noResultsText: 'Keine Treffer für',
            footer: {
              selectText: 'öffnen',
              navigateText: 'auswählen',
              closeText: 'schließen',
            },
          },
        },
      },
    },
    outline: { level: [2, 3], label: 'Auf dieser Seite' },
    docFooter: { prev: 'Zurück', next: 'Weiter' },
    lastUpdated: { text: 'Zuletzt geändert', formatOptions: { dateStyle: 'medium' } },
    darkModeSwitchLabel: 'Darstellung',
    lightModeSwitchTitle: 'Zur hellen Darstellung wechseln',
    darkModeSwitchTitle: 'Zur dunklen Darstellung wechseln',
    sidebarMenuLabel: 'Menü',
    returnToTopLabel: 'Nach oben',
    skipToContentLabel: 'Zum Inhalt springen',
    notFound: {
      title: 'Seite nicht gefunden',
      quote: 'Die Adresse stimmt nicht oder die Seite wurde verschoben.',
      linkLabel: 'Zur Startseite',
      linkText: 'Zur Startseite',
    },
    footer: {
      message: 'Kostenlos unter der MIT-Lizenz.',
      copyright: 'Copyright © Sebastiano Schwarz',
    },
  },
});
