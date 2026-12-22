const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');
const { createBackup } = require('./backup');
const { needsUpgrade, upgradeSchema } = require('./schema');

// The mysqlite.db that ships inside the app is only a seed. Writing to it in
// place would keep the user's data inside the installation directory, and on
// Windows the Squirrel installer puts every version into its own app-<version>
// folder - so the next update would leave the whole database behind in the old
// one. Keep the working copy in the per-user data directory instead: it is
// writable even when the app is installed under C:\Program Files, and it
// survives updates.
//
// Electron resolves userData to
//   %APPDATA%\OGS Planer                 (Windows)
//   ~/Library/Application Support/...    (macOS)
//   ~/.config/OGS Planer                 (Linux)
const SEED_PATH = path.join(__dirname, '../db/mysqlite.db');
const DB_PATH = path.join(app.getPath('userData'), 'mysqlite.db');

const BACKUP_DIR = path.join(app.getPath('userData'), 'backups');

const isNew = !fs.existsSync(DB_PATH);
if (isNew) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.copyFileSync(SEED_PATH, DB_PATH);
}

const db = require('better-sqlite3')(DB_PATH);

// Keep the data as the previous version left it before changing its structure.
if (!isNew && needsUpgrade(db)) createBackup(DB_PATH, BACKUP_DIR);
upgradeSchema(db);

exports.db = db;
exports.dbPath = DB_PATH;
exports.backupDir = BACKUP_DIR;
