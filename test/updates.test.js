const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { afterEach, beforeEach, describe, it } = require('node:test');
const { findUpdate, isAutomatic, isNewer, setAutomatic } = require('../src/assets/models/updates');

describe('isNewer', () => {
  it('compares versions by number', () => {
    for (const newer of ['v2.3.1', '2.4.0', 'v2.10.0', 'v3.0.0']) assert.equal(isNewer(newer, '2.3.0'), true, newer);
    for (const other of ['v2.3.0', '2.2.9', 'v1.10.10']) assert.equal(isNewer(other, '2.3.0'), false, other);
  });

  it('rejects anything that is not a version', () => {
    for (const tag of [undefined, '', 'latest', 'v2.4', 'v2.4.0-beta.1']) assert.throws(() => isNewer(tag, '2.3.0'));
  });
});

describe('findUpdate', () => {
  const answer = (body, init) => async () => Response.json(body, init);

  it('returns the version of a newer release', async () => {
    assert.equal(await findUpdate(answer({ tag_name: 'v2.4.0' }), '2.3.0'), '2.4.0');
  });

  it('returns nothing when the app is up to date', async () => {
    assert.equal(await findUpdate(answer({ tag_name: 'v2.3.0' }), '2.3.0'), '');
  });

  it('fails when GitHub refuses to answer', async () => {
    await assert.rejects(findUpdate(answer({ message: 'rate limit' }, { status: 403 }), '2.3.0'), /status 403/);
  });

  it('fails when something else answers, like the login page of a network', async () => {
    await assert.rejects(findUpdate(async () => new Response('<html></html>'), '2.3.0'));
  });

  it('does not tell which version is installed', async () => {
    let request;
    await findUpdate(async (...args) => {
      request = args;
      return Response.json({ tag_name: 'v2.4.0' });
    }, '2.3.0');

    assert.equal(JSON.stringify(request).includes('2.3.0'), false);
  });
});

describe('settings', () => {
  let directory;
  let file;
  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ogs-planer-test-'));
    file = path.join(directory, 'settings.json');
  });
  afterEach(() => fs.rmSync(directory, { recursive: true }));

  it('are kept', () => {
    assert.equal(isAutomatic(file), true);
    setAutomatic(file, false);
    assert.equal(isAutomatic(file), false);
    setAutomatic(file, true);
    assert.equal(isAutomatic(file), true);
  });

  it('fall back to the default when the file is damaged', () => {
    for (const content of ['', '{', 'null']) {
      fs.writeFileSync(file, content);
      assert.equal(isAutomatic(file), true);
    }
  });
});
