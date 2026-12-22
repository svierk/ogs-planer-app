const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { afterEach, beforeEach, describe, it } = require('node:test');
const { startApp } = require('./support/app');

const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];

let userData;
let app;

beforeEach(() => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'ogs-planer-test-'));
  app = startApp(userData);
});
afterEach(() => {
  app.close();
  fs.rmSync(userData, { recursive: true });
});

const schedule = (lunchTime) => DAYS.map((day) => ({ day, lunchTime, homeworkTime: '12:15' }));
const course = { name: 'Chor', teacher: 'B', day: 'Montag', start: '14:00', end: '15:00' };

describe('children', () => {
  it('are created with empty optional values', () => {
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });

    assert.deepEqual(app.read('getChildren'), [
      {
        id: 1,
        firstName: 'Ada',
        lastName: 'Test',
        phone: null,
        mobile: null,
        emergencyContact: null,
        classId: null,
        pickupAuthorization: null,
        allergies: null,
      },
    ]);
  });

  it('are updated one at a time', () => {
    app.send('createClass', { name: '1a' });
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
    app.send('createChild', { firstName: 'Bo', lastName: 'Test' });

    app.send('updateChild', { id: 1, firstName: 'Eva', lastName: 'Neu', classId: '1', allergies: 'Nüsse' });

    const [first, second] = app.read('getChildren');
    assert.equal(first.firstName, 'Eva');
    assert.equal(+first.classId, 1);
    assert.equal(first.allergies, 'Nüsse');
    assert.equal(second.firstName, 'Bo');
  });

  it('are deleted together with all of their activities, and only theirs', () => {
    app.send('createCourse', course);
    for (const childId of [1, 2]) {
      app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
      const items = DAYS.map((day) => ({ childId, day, participation: 1, start: '1. Stunde', pickupType: 'Bus' }));
      for (const table of ['EarlyCare', 'Lunch', 'Homework', 'Pickup']) app.send(`create${table}`, items);
      app.send('createChildCourses', [{ childId, courseId: 1 }]);
    }

    app.send('deleteChild', 1);

    assert.deepEqual(
      app.read('getChildren').map(({ id }) => id),
      [2]
    );
    for (const table of ['EarlyCare', 'Lunch', 'Homework', 'Pickup', 'ChildCourses']) {
      const childIds = app.read(`get${table}`).map(({ childId }) => childId);
      assert.deepEqual([...new Set(childIds)], [2], table);
    }
  });
});

describe('classes', () => {
  beforeEach(() => app.send('createClass', { name: '1a', teacher: 'A', schedule: schedule('11:45') }));

  it('are created with their schedule', () => {
    assert.deepEqual(app.read('getClasses'), [{ id: 1, name: '1a', teacher: 'A' }]);
    assert.deepEqual(
      app.read('getClassSchedules').map(({ classId, day, lunchTime }) => [classId, day, lunchTime]),
      DAYS.map((day) => [1, day, '11:45'])
    );
  });

  it('are updated without duplicating their schedule', () => {
    app.send('updateClass', { id: 1, name: '2a', schedule: schedule('12:30') });

    assert.deepEqual(app.read('getClasses'), [{ id: 1, name: '2a', teacher: null }]);
    assert.deepEqual(
      app.read('getClassSchedules').map(({ lunchTime }) => lunchTime),
      Array(5).fill('12:30')
    );
  });

  it('are deleted without deleting their children', () => {
    app.send('createChild', { firstName: 'Ada', lastName: 'Test', classId: '1' });

    app.send('deleteClass', 1);

    assert.deepEqual(app.read('getClasses'), []);
    assert.deepEqual(app.read('getClassSchedules'), []);
    assert.equal(app.read('getChildren')[0].classId, null);
  });
});

describe('courses', () => {
  beforeEach(() => app.send('createCourse', course));

  it('are created and updated', () => {
    assert.deepEqual(app.read('getCourses'), [{ id: 1, ...course, note: null }]);

    app.send('updateCourse', { id: 1, ...course, name: 'Tanz', note: 'Aula' });

    assert.deepEqual(app.read('getCourses'), [{ id: 1, ...course, name: 'Tanz', note: 'Aula' }]);
  });

  it('are deleted together with the choices of the children', () => {
    app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
    app.send('createChildCourses', [{ childId: 1, courseId: 1 }]);

    app.send('deleteCourse', 1);

    assert.deepEqual(app.read('getCourses'), []);
    assert.deepEqual(app.read('getChildCourses'), []);
  });
});

describe('course choices of a child', () => {
  const choices = () => app.read('getChildCourses').map(({ childId, courseId }) => [childId, courseId]);

  beforeEach(() => {
    for (const firstName of ['Ada', 'Bo']) app.send('createChild', { firstName, lastName: 'Test' });
    for (const name of ['Chor', 'Tanz', 'Kunst']) app.send('createCourse', { ...course, name });
    app.send('createChildCourses', [
      { childId: 1, courseId: 1 },
      { childId: 1, courseId: 2 },
    ]);
    app.send('createChildCourses', [{ childId: 2, courseId: 1 }]);
  });

  it('are replaced', () => {
    app.send('updateChildCourses', [{ childId: 1, courseId: 3 }]);

    assert.deepEqual(choices(), [
      [2, 1],
      [1, 3],
    ]);
  });

  it('are removed when only the child is given', () => {
    app.send('updateChildCourses', 1);

    assert.deepEqual(choices(), [[2, 1]]);
  });
});

for (const [table, first, second] of [
  ['EarlyCare', { participation: 1, start: '1. Stunde' }, { participation: 0, start: '2. Stunde', note: 'neu' }],
  ['Lunch', { participation: 1 }, { participation: 0, note: 'neu' }],
  ['Homework', { participation: 1 }, { participation: 0, note: 'neu' }],
  [
    'Pickup',
    { pickupTime: '15:00', pickupType: 'Bus' },
    { pickupTime: '16:00', pickupType: 'Geht allein', note: 'neu' },
  ],
]) {
  describe(table, () => {
    const items = (value) => DAYS.map((day) => ({ childId: 1, day, ...value }));
    const stored = () => app.read(`get${table}`).map(({ id, ...item }) => item);

    beforeEach(() => {
      app.send('createChild', { firstName: 'Ada', lastName: 'Test' });
      app.send(`create${table}`, items(first));
    });

    it('is stored for every day', () => {
      assert.deepEqual(stored(), items({ ...first, note: null }));
    });

    it('is updated without duplicating a day', () => {
      app.send(`update${table}`, items(second));

      assert.deepEqual(stored(), items(second));
    });

    it('is stored completely or not at all', () => {
      const [monday, ...others] = items(second);

      assert.throws(() => app.send(`update${table}`, [monday, { ...others[0], day: null }]));
      assert.deepEqual(stored(), items({ ...first, note: null }));
    });
  });
}
