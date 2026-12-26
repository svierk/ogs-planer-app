/**
 * Checks how links in the Markdown copies of the docs are made absolute - see
 * scripts/docs/llms-links.mjs. Run with `npm run test:docs`.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { absolutizeFile, absolutizeLinks, resolveLink, sourcePathFor } from './llms-links.mjs';

const base = '/ogs-planer-app/';
const urls = {
  siteUrl: 'https://svierk.github.io/ogs-planer-app/',
  repoBlob: 'https://github.com/svierk/ogs-planer-app/blob/main/',
};
const site = (path) => `${urls.siteUrl}${path}`;

describe('resolveLink', () => {
  const cases = [
    // [target, page it appears on, expected]
    ['/images/classes.webp', 'records/classes.md', site('images/classes.webp')],
    ['/records/courses', 'records/classes.md', site('records/courses.md')],
    ['courses.md', 'records/classes.md', site('records/courses.md')],
    ['/data#daten-sichern', 'index.md', site('data.md#daten-sichern')],
    ['/lists/', 'index.md', site('lists.md')],
    ['/', 'records/classes.md', site('')],
    ['../LICENSE.md', 'data.md', `${urls.repoBlob}LICENSE.md`],
    ['https://github.com/svierk', 'data.md', 'https://github.com/svierk'],
    ['#suche', 'records/index.md', '#suche'],
  ];
  for (const [target, page, expected] of cases) {
    test(`${target} on ${page}`, () => assert.equal(resolveLink(target, page, urls), expected));
  }
});

test('absolutizeLinks leaves fenced code alone', () => {
  const markdown = '[Klassen](/records/classes)\n\n```md\n[Klassen](/records/classes)\n```\n';
  assert.equal(
    absolutizeLinks(markdown, 'index.md', urls),
    `[Klassen](${site('records/classes.md')})\n\n\`\`\`md\n[Klassen](/records/classes)\n\`\`\`\n`
  );
});

test('absolutizeLinks drops the class of an image', () => {
  assert.equal(
    absolutizeLinks('![Klassen](/images/classes.webp){.window}\n', 'records/classes.md', urls),
    `![Klassen](${site('images/classes.webp')})\n`
  );
});

test('sourcePathFor finds index pages', () => {
  const isFile = (path) => path === 'records/index.md';
  assert.equal(sourcePathFor(`${base}records.md`, base, isFile), 'records/index.md');
  assert.equal(sourcePathFor(`${base}records/classes.md`, base, isFile), 'records/classes.md');
});

test('absolutizeFile resolves each page of llms-full.txt against its own url', () => {
  const content = [
    `---\nurl: ${base}records/classes.md\n---\n# Klassen\n\n[Kurse](courses.md)\n\n`,
    `---\nurl: ${base}lists/information.md\ndescription: >-\n  Kontakte\n  und Allergien.\n---\n# Kontakte\n\n[Listen](index.md)\n`,
  ].join('');
  const result = absolutizeFile(content, { base, isFile: () => false, ...urls });
  assert.ok(result.includes(`[Kurse](${site('records/courses.md')})`));
  assert.ok(result.includes(`[Listen](${site('lists.md')})`));
  assert.ok(result.includes('description: >-\n  Kontakte\n  und Allergien.\n---\n'));
});
