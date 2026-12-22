const assert = require('node:assert/strict');
const path = require('node:path');
const { beforeEach, describe, it } = require('node:test');
const Database = require('better-sqlite3');
const { needsUpgrade, upgradeSchema } = require('../src/assets/models/schema');

// The database shipped with the app still has the schema of version 1.4.0.
const SEED = path.join(__dirname, '../src/assets/db/mysqlite.db');
const KEYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const openSeed = () => new Database(new Database(SEED, { readonly: true }).serialize());
const dump = (db) =>
  db
    .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map(({ name, sql }) => [name, sql, db.prepare(`SELECT * FROM ${name}`).all()]);
const insert = (db, table, row) =>
  db
    .prepare(`INSERT INTO ${table} (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => '?')})`)
    .run(...Object.values(row));
const perDay = (prefix, values) => Object.fromEntries(KEYS.map((key, i) => [`${prefix}${key}`, values[i]]));

describe('upgradeSchema', () => {
  let db;

  beforeEach(() => {
    db = openSeed();
  });

  it('moves the data of every weekday column into its own row', () => {
    insert(db, 'children', { firstName: 'Ada', lastName: 'Test', classId: 7 });
    insert(db, 'classes', {
      id: 7,
      name: '1a',
      teacher: 'T',
      ...perDay('lunch', ['11:45', '12:30', '11:45', '11:45', '13:20']),
      ...perDay('homework', ['12:15', '13:00', '12:15', '12:15', '13:45']),
    });
    insert(db, 'earlyCare', {
      childId: 1,
      ...perDay('earlyCareParticipation', [1, 0, 1, 0, 1]),
      ...perDay('earlyCareStart', ['1. Stunde', '2. Stunde', '1. Stunde', '1. Stunde', '2. Stunde']),
      earlyCareNoteFriday: 'note',
    });
    insert(db, 'lunch', { childId: 1, ...perDay('lunchParticipation', [1, 1, 0, 0, 1]), lunchNoteMonday: 'veg' });
    insert(db, 'homework', { childId: 1, ...perDay('homeworkParticipation', [0, 1, 1, 1, 1]) });
    insert(db, 'pickup', {
      childId: 1,
      pickupTimeMonday: '15:00',
      ...perDay('pickupType', Array(5).fill('Wird abgeholt')),
    });

    assert.equal(needsUpgrade(db), true);
    upgradeSchema(db);
    assert.equal(needsUpgrade(db), false);

    const rows = (sql) => db.prepare(sql).raw().all();
    assert.deepEqual(rows('SELECT id, name, teacher FROM classes'), [[7, '1a', 'T']]);
    assert.deepEqual(rows("SELECT lunchTime, homeworkTime FROM classSchedule WHERE classId = 7 AND day = 'Freitag'"), [
      ['13:20', '13:45'],
    ]);
    assert.deepEqual(rows('SELECT day, participation, start, note FROM earlyCare ORDER BY id'), [
      ['Montag', 1, '1. Stunde', null],
      ['Dienstag', 0, '2. Stunde', null],
      ['Mittwoch', 1, '1. Stunde', null],
      ['Donnerstag', 0, '1. Stunde', null],
      ['Freitag', 1, '2. Stunde', 'note'],
    ]);
    assert.deepEqual(rows('SELECT participation, note FROM lunch ORDER BY id'), [
      [1, 'veg'],
      [1, null],
      [0, null],
      [0, null],
      [1, null],
    ]);
    assert.deepEqual(rows('SELECT participation FROM homework ORDER BY id').flat(), [0, 1, 1, 1, 1]);
    assert.deepEqual(rows("SELECT pickupTime, pickupType FROM pickup WHERE day IN ('Montag', 'Dienstag')"), [
      ['15:00', 'Wird abgeholt'],
      [null, 'Wird abgeholt'],
    ]);
    assert.deepEqual(rows("SELECT name FROM sqlite_master WHERE name LIKE '%old%'"), []);
  });

  it('keeps all rows when a participation is empty', () => {
    insert(db, 'lunch', { childId: 1, ...perDay('lunchParticipation', [1, 1, 1, 1, 1]) });
    insert(db, 'lunch', { childId: 2, ...perDay('lunchParticipation', [1, null, 1, 1, 1]) });

    upgradeSchema(db);

    assert.equal(db.prepare('SELECT sum(participation) FROM lunch').pluck().get(), 9);
    assert.equal(db.prepare('SELECT count(*) FROM lunch').pluck().get(), 10);
  });

  it('uses the latest of several rows for the same child and skips rows without one', () => {
    insert(db, 'homework', { childId: 1, homeworkNoteMonday: 'old' });
    insert(db, 'homework', { childId: 1, homeworkNoteMonday: 'new' });
    insert(db, 'homework', { homeworkNoteMonday: 'nobody' });

    upgradeSchema(db);

    assert.deepEqual(db.prepare("SELECT childId, note FROM homework WHERE day = 'Montag'").raw().all(), [[1, 'new']]);
  });

  it('adds the child columns that version 1.0.0 did not have', () => {
    for (const column of ['mobile', 'emergencyContact', 'pickupAuthorization', 'allergies']) {
      db.exec(`ALTER TABLE children DROP COLUMN ${column}`);
    }
    insert(db, 'children', { firstName: 'Ada', lastName: 'Test' });

    upgradeSchema(db);

    const [child] = db.prepare('SELECT * FROM children').all();
    assert.equal(child.firstName, 'Ada');
    assert.equal(child.allergies, null);
  });

  it('leaves the database untouched when it fails', () => {
    insert(db, 'lunch', { childId: 1, ...perDay('lunchParticipation', [1, 1, 1, 1, 1]) });
    // the leftover name collides once the other tables have been changed
    db.exec('CREATE TABLE classes_old (id INTEGER)');
    const before = dump(db);

    assert.throws(() => upgradeSchema(db));

    assert.deepEqual(dump(db), before);
  });

  it('does not change a current database', () => {
    upgradeSchema(db);
    insert(db, 'children', { firstName: 'Ada', lastName: 'Test' });
    const before = dump(db);

    upgradeSchema(db);

    assert.deepEqual(dump(db), before);
  });
});
