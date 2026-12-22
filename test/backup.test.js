const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { afterEach, beforeEach, describe, it } = require('node:test');
const Database = require('better-sqlite3');
const { InvalidDatabaseError, MAX_BACKUPS, createBackup, stageImport } = require('../src/assets/models/backup');

const SEED = path.join(__dirname, '../src/assets/db/mysqlite.db');

let directory;
beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ogs-planer-test-'));
});
afterEach(() => fs.rmSync(directory, { recursive: true }));

describe('createBackup', () => {
  it('copies the database', () => {
    const backup = createBackup(SEED, path.join(directory, 'backups'));

    assert.deepEqual(fs.readFileSync(backup), fs.readFileSync(SEED));
  });

  it('removes only its own oldest backups', () => {
    const old = Array.from(
      { length: MAX_BACKUPS },
      (_, i) => `ogs-planer-sicherung-2020-01-0${i + 1}T00-00-00-000Z.db`
    );
    for (const name of [...old, 'eigene-datei.db']) fs.writeFileSync(path.join(directory, name), '');

    const backup = createBackup(SEED, directory);

    assert.deepEqual(fs.readdirSync(directory).sort(), ['eigene-datei.db', ...old.slice(1), path.basename(backup)]);
  });
});

describe('stageImport', () => {
  let source;
  let staged;
  beforeEach(() => {
    source = path.join(directory, 'source.db');
    staged = path.join(directory, 'staged.db');
  });

  const assertRejected = () => {
    const before = fs.readFileSync(source);
    assert.throws(() => stageImport(source, staged), InvalidDatabaseError);
    assert.equal(fs.existsSync(staged), false);
    assert.deepEqual(fs.readFileSync(source), before);
  };

  it('upgrades a copy of an older database and counts its records', () => {
    fs.copyFileSync(SEED, source);
    const db = new Database(source);
    db.exec("INSERT INTO children (firstName, lastName) VALUES ('Ada', 'Test'), ('Bo', 'Test')");
    db.exec("INSERT INTO classes (name) VALUES ('1a')");
    db.close();
    const before = fs.readFileSync(source);

    assert.deepEqual(stageImport(source, staged), { children: 2, classes: 1, courses: 0 });

    assert.deepEqual(fs.readFileSync(source), before);
    const result = new Database(staged, { readonly: true });
    assert.equal(result.prepare('SELECT count(*) FROM classSchedule').pluck().get(), 5);
    result.close();
  });

  it('rejects a file that is not a database', () => {
    fs.writeFileSync(source, 'SQLite format 3\0 but nothing else'.repeat(100));
    assertRejected();
  });

  it('rejects an empty file', () => {
    fs.writeFileSync(source, '');
    assertRejected();
  });

  it('rejects the database of another application', () => {
    const db = new Database(source);
    db.exec('CREATE TABLE children (id INTEGER, name TEXT)');
    db.close();
    assertRejected();
  });

  it('rejects a truncated database', () => {
    fs.writeFileSync(source, fs.readFileSync(SEED).subarray(0, 20000));
    assertRejected();
  });

  it('reports an unreadable file as such', () => {
    assert.throws(() => stageImport(source, staged), { code: 'ENOENT' });
  });
});
