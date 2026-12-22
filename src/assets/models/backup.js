// Backups of the live database and the checks an imported file has to pass
// before it may replace it. Free of Electron, see schema.js.
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const { upgradeSchema } = require('./schema');

const BACKUP_NAME = /^ogs-planer-sicherung-[\dTZ-]+\.db$/;

// Backups contain personal data of children, also of ones deleted since. Keep
// enough of them to recover from a mistake, but do not pile them up.
const MAX_BACKUPS = 5;

// What a file needs to have at least to be a database of this app, whichever
// version wrote it.
const REQUIRED_COLUMNS = { children: ['id', 'firstName', 'lastName'], classes: ['id', 'name'] };

class InvalidDatabaseError extends Error {}

/**
 * Copies the database into `directory` and removes the oldest backups there.
 *
 * A plain file copy is safe: the database runs in SQLite's default
 * rollback-journal mode, so the file is complete between transactions.
 * @returns the path of the backup
 */
function createBackup(dbPath, directory) {
  fs.mkdirSync(directory, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = path.join(directory, `ogs-planer-sicherung-${timestamp}.db`);
  fs.copyFileSync(dbPath, target, fs.constants.COPYFILE_EXCL);

  const backups = fs
    .readdirSync(directory)
    .filter((name) => BACKUP_NAME.test(name))
    .toSorted((a, b) => a.localeCompare(b));
  for (const name of backups.slice(0, -MAX_BACKUPS)) fs.rmSync(path.join(directory, name));

  return target;
}

function checkDatabase(db) {
  if (db.pragma('integrity_check', { simple: true }) !== 'ok') throw new InvalidDatabaseError('database is damaged');

  for (const [table, columns] of Object.entries(REQUIRED_COLUMNS)) {
    const existing = new Set(db.pragma(`table_info(${table})`).map((column) => column.name));
    if (!columns.every((column) => existing.has(column))) {
      throw new InvalidDatabaseError(`table ${table} is missing or incomplete`);
    }
  }
}

/**
 * Copies `source` to `stagedPath`, checks it and upgrades it to the current
 * schema there. Neither the source nor the live database is touched.
 * @returns the number of children, classes and courses in the file
 * @throws InvalidDatabaseError if the file is not a usable database of this app
 */
function stageImport(source, stagedPath) {
  fs.copyFileSync(source, stagedPath);

  let db;
  try {
    db = new Database(stagedPath);
    checkDatabase(db);
    db.pragma('journal_mode = DELETE');
    upgradeSchema(db);
    const count = (table) => db.prepare(`SELECT count(*) FROM ${table}`).pluck().get();
    return { children: count('children'), classes: count('classes'), courses: count('courses') };
  } catch (error) {
    db?.close();
    fs.rmSync(stagedPath, { force: true });
    throw error instanceof InvalidDatabaseError ? error : new InvalidDatabaseError(error.message, { cause: error });
  } finally {
    if (db?.open) db.close();
  }
}

module.exports = { InvalidDatabaseError, MAX_BACKUPS, createBackup, stageImport };
