// Creates the database schema and lifts databases of older versions to it.
//
// Free of Electron on purpose: the functions only work on the handle they are
// given, so an imported file can be upgraded before it replaces the live
// database, and test/ can run them in plain Node.js.

const DAYS = [
  { key: 'Monday', label: 'Montag' },
  { key: 'Tuesday', label: 'Dienstag' },
  { key: 'Wednesday', label: 'Mittwoch' },
  { key: 'Thursday', label: 'Donnerstag' },
  { key: 'Friday', label: 'Freitag' },
];

// Up to version 1.4.0 these tables had one column per weekday and field, e.g.
// lunchNoteMonday. `columns` maps today's column to the old prefix.
const WIDE_TABLES = [
  {
    table: 'earlyCare',
    marker: 'earlyCareParticipationMonday',
    columns: { participation: 'earlyCareParticipation', start: 'earlyCareStart', note: 'earlyCareNote' },
  },
  {
    table: 'lunch',
    marker: 'lunchParticipationMonday',
    columns: { participation: 'lunchParticipation', note: 'lunchNote' },
  },
  {
    table: 'homework',
    marker: 'homeworkParticipationMonday',
    columns: { participation: 'homeworkParticipation', note: 'homeworkNote' },
  },
  {
    table: 'pickup',
    marker: 'pickupTimeMonday',
    columns: { pickupTime: 'pickupTime', pickupType: 'pickupType', note: 'pickupNote' },
  },
];

// Columns that were added to `children` after version 1.0.0.
const LATER_CHILD_COLUMNS = ['mobile', 'emergencyContact', 'pickupAuthorization', 'allergies'];

function hasColumn(db, table, column) {
  // An unknown table has no columns, so this covers a missing table as well.
  return db
    .prepare('SELECT name FROM pragma_table_info(?)')
    .all(table)
    .some((c) => c.name === column);
}

function missingChildColumns(db) {
  if (!hasColumn(db, 'children', 'id')) return [];
  return LATER_CHILD_COLUMNS.filter((column) => !hasColumn(db, 'children', column));
}

function createTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS children (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      phone TEXT,
      mobile TEXT,
      emergencyContact TEXT,
      classId INTEGER,
      pickupAuthorization TEXT,
      allergies TEXT
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      teacher TEXT
    );

    CREATE TABLE IF NOT EXISTS classSchedule (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      classId INTEGER NOT NULL,
      day TEXT NOT NULL,
      lunchTime TEXT,
      homeworkTime TEXT,
      UNIQUE(classId, day)
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      teacher TEXT NOT NULL,
      day TEXT NOT NULL,
      start TEXT NOT NULL,
      end TEXT NOT NULL,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS childCourses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      childId INTEGER NOT NULL,
      courseId INTEGER NOT NULL,
      UNIQUE(childId, courseId)
    );

    CREATE TABLE IF NOT EXISTS earlyCare (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      childId INTEGER NOT NULL,
      day TEXT NOT NULL,
      participation INTEGER NOT NULL DEFAULT 0,
      start TEXT,
      note TEXT,
      UNIQUE(childId, day)
    );

    CREATE TABLE IF NOT EXISTS lunch (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      childId INTEGER NOT NULL,
      day TEXT NOT NULL,
      participation INTEGER NOT NULL DEFAULT 0,
      note TEXT,
      UNIQUE(childId, day)
    );

    CREATE TABLE IF NOT EXISTS homework (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      childId INTEGER NOT NULL,
      day TEXT NOT NULL,
      participation INTEGER NOT NULL DEFAULT 0,
      note TEXT,
      UNIQUE(childId, day)
    );

    CREATE TABLE IF NOT EXISTS pickup (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      childId INTEGER NOT NULL,
      day TEXT NOT NULL,
      pickupTime TEXT,
      pickupType TEXT,
      note TEXT,
      UNIQUE(childId, day)
    );
  `);
}

// One row with a column per weekday becomes five rows. The old tables had no
// constraints, the new ones do: an empty participation counts as "no" - the
// lists never included it either - and of several rows for the same child the
// last one wins.
function copyWideTable(db, { table, columns }) {
  const names = Object.keys(columns);
  const insert = db.prepare(
    `INSERT OR REPLACE INTO ${table} (childId, day, ${names.join(', ')}) VALUES (?, ?${', ?'.repeat(names.length)})`
  );
  for (const row of db.prepare(`SELECT * FROM ${table}_old WHERE childId IS NOT NULL ORDER BY id`).all()) {
    for (const { key, label } of DAYS) {
      const values = names.map((name) => row[`${columns[name]}${key}`] ?? (name === 'participation' ? 0 : null));
      insert.run(row.childId, label, ...values);
    }
  }
}

function copyWideClasses(db) {
  const insertClass = db.prepare('INSERT INTO classes (id, name, teacher) VALUES (?, ?, ?)');
  const insertSchedule = db.prepare(
    'INSERT OR IGNORE INTO classSchedule (classId, day, lunchTime, homeworkTime) VALUES (?, ?, ?, ?)'
  );
  for (const row of db.prepare('SELECT * FROM classes_old').all()) {
    insertClass.run(row.id, row.name ?? '', row.teacher);
    for (const { key, label } of DAYS) {
      insertSchedule.run(row.id, label, row[`lunch${key}`] ?? null, row[`homework${key}`] ?? null);
    }
  }
}

/** Tells whether the database stems from a version with an older schema. */
exports.needsUpgrade = (db) =>
  hasColumn(db, 'classes', 'lunchMonday') ||
  WIDE_TABLES.some(({ table, marker }) => hasColumn(db, table, marker)) ||
  missingChildColumns(db).length > 0;

/**
 * Brings the database to the current schema. Runs in a single transaction: if
 * anything fails, the database stays exactly as it was.
 */
exports.upgradeSchema = (db) => {
  db.transaction(() => {
    const wideTables = WIDE_TABLES.filter(({ table, marker }) => hasColumn(db, table, marker));
    const wideClasses = hasColumn(db, 'classes', 'lunchMonday');

    for (const { table } of wideTables) db.exec(`ALTER TABLE ${table} RENAME TO ${table}_old`);
    if (wideClasses) db.exec('ALTER TABLE classes RENAME TO classes_old');
    for (const column of missingChildColumns(db)) db.exec(`ALTER TABLE children ADD COLUMN ${column} TEXT`);

    createTables(db);

    for (const wideTable of wideTables) {
      copyWideTable(db, wideTable);
      db.exec(`DROP TABLE ${wideTable.table}_old`);
    }
    if (wideClasses) {
      copyWideClasses(db);
      db.exec('DROP TABLE classes_old');
    }
  })();
};
