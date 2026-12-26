/**
 * The example school of the documentation. All names are invented, and the phone numbers are from
 * the ranges that are reserved for films and books, so nobody can be reached under them.
 * docs/example-school.md describes the school and offers it as a file for the app.
 */

// Lunch and the homework time after it, as the app offers them
const EARLY = ['11:45', '12:15'];
const MIDDLE = ['12:30', '13:00'];
const LATE = ['13:20', '13:45'];

const FIRST = '1. Stunde';
const SECOND = '2. Stunde';

const NUTS = 'Keine Nüsse';
const VEGETARIAN = 'Vegetarisch';

/** Monday to Friday with the same entries. `changes` replaces them on single days, 0 is Monday. */
const week = (entries, changes = {}) => [0, 1, 2, 3, 4].map((day) => ({ ...entries, ...changes[day] }));

const afternoon = { lunch: true, homework: true };
const off = { lunch: false, homework: false, pickup: undefined };

/** Every day until the late afternoon, on Friday without homework. */
const fullWeek = (entries = {}, changes = {}) =>
  week({ ...afternoon, pickup: '16:00', ...entries }, { 4: { homework: false, pickup: '15:00' }, ...changes });
/** Every day, but only until the homework is done. */
const shortWeek = (entries = {}, changes = {}) => week({ ...afternoon, pickup: '15:00', ...entries }, changes);
/** Monday, Wednesday and Thursday. */
const threeDays = (entries = {}, changes = {}) => fullWeek(entries, { 1: off, 4: off, ...changes });

const children = {
  '1a': [
    ['Mila', 'Albers', fullWeek({ early: FIRST }), ['Basteln']],
    ['Jonte', 'Brinkmann', fullWeek({ early: SECOND, lunchNote: NUTS }), ['Fußball'], { allergies: 'Nüsse' }],
    ['Lina', 'Dietz', threeDays(), []],
    ['Oskar', 'Feldmann', shortWeek({}, { 2: { pickup: '14:45', pickupNote: 'Oma holt ab' } }), ['Chor']],
    ['Thea', 'Krämer', fullWeek({}, { 0: { early: FIRST }, 3: { early: FIRST } }), ['Basteln', 'Leseclub']],
  ],
  '1b': [
    ['Bela', 'Conrad', shortWeek({ early: FIRST }), []],
    ['Frida', 'Heller', fullWeek({}, { 1: { pickup: '15:30' } }), ['Garten']],
    ['Karl', 'Jansen', threeDays({ early: SECOND }), ['Fußball']],
    ['Romy', 'Otte', fullWeek({ lunchNote: VEGETARIAN }), ['Chor']],
    ['Tarek', 'Yildirim', fullWeek({}, { 4: { ...off } }), ['Fußball']],
  ],
  '2a': [
    ['Ida', 'Bachmann', fullWeek({ early: FIRST }), ['Chor']],
    ['Leo', 'Ehlers', shortWeek({ alone: true }), []],
    ['Nora', 'Grote', fullWeek({ lunchNote: 'Laktosefrei' }), ['Basteln'], { allergies: 'Laktose' }],
    ['Samuel', 'Petersen', threeDays(), ['Schach']],
    ['Yara', 'Voss', fullWeek({}, { 2: { early: SECOND } }), ['Garten', 'Leseclub']],
  ],
  '2b': [
    ['Anton', 'Decker', fullWeek(), ['Fußball', 'Schach']],
    ['Elif', 'Kaya', fullWeek({ early: SECOND, lunchNote: 'Kein Schweinefleisch' }), ['Chor']],
    ['Greta', 'Lorenz', shortWeek(), []],
    ['Mats', 'Reuter', threeDays({ early: FIRST }), ['Fußball'], { allergies: 'Bienenstiche' }],
    ['Zoe', 'Winkler', fullWeek({}, { 1: { pickupNote: 'Fährt mit Familie Decker' } }), ['Basteln']],
  ],
  '3a': [
    ['Emil', 'Arndt', fullWeek({ alone: true }, { 0: { alone: false } }), ['Fußball']],
    ['Hanna', 'Berg', fullWeek({ lunchNote: NUTS }), ['Garten', 'Chor'], { allergies: 'Erdnüsse, Haselnüsse' }],
    ['Jakob', 'Engelke', shortWeek({}, { 0: { homeworkNote: 'Übt Lesen mit Frau Sommer' } }), []],
    ['Malik', 'Haddad', fullWeek({ early: SECOND }), ['Schach']],
    ['Paula', 'Rabe', fullWeek({ lunchNote: VEGETARIAN }, { 3: { ...off } }), ['Leseclub']],
    ['Theo', 'Stein', threeDays({ alone: true, pickupNote: 'Bus 14' }), ['Fußball']],
  ],
  '3b': [
    ['Clara', 'Friese', fullWeek(), ['Chor']],
    ['Finn', 'Hartung', shortWeek({ alone: true }), ['Schach']],
    ['Leyla', 'Nasser', fullWeek({ early: FIRST }), ['Garten']],
    ['Moritz', 'Seidel', threeDays({}, { 0: { homeworkNote: 'Förderplan Mathe' } }), ['Fußball']],
    ['Tilda', 'Wolter', fullWeek(), ['Leseclub'], { allergies: 'Pollen' }],
  ],
  '4a': [
    ['Ben', 'Carstens', fullWeek({ alone: true }), ['Fußball', 'Schach']],
    ['Charlotte', 'Ebert', shortWeek({ alone: true }), ['Chor']],
    ['Ilyas', 'Demir', fullWeek({ lunchNote: 'Kein Schweinefleisch' }), ['Schach']],
    ['Marie', 'Kuhn', threeDays({ alone: true }), []],
  ],
  '4b': [
    ['David', 'Goldmann', fullWeek({ alone: true }), ['Fußball']],
    ['Emma', 'Lüders', fullWeek({ early: SECOND, alone: true }), ['Garten', 'Leseclub']],
    ['Henri', 'Paulsen', shortWeek({ alone: true }, { 4: { ...off } }), ['Schach']],
    ['Luisa', 'Thiel', threeDays({ alone: true }), ['Chor'], { allergies: 'Weizen (Zöliakie)' }],
  ],
};

const RELATIVES = ['Oma', 'Opa', 'Tante', 'Onkel'];

export const exampleSchool = {
  classes: [
    { name: '1a', teacher: 'Frau Berger', lunch: [EARLY, EARLY, EARLY, EARLY, EARLY] },
    { name: '1b', teacher: 'Herr Keller', lunch: [EARLY, EARLY, EARLY, EARLY, EARLY] },
    { name: '2a', teacher: 'Frau Hoffmann', lunch: [EARLY, MIDDLE, EARLY, MIDDLE, EARLY] },
    { name: '2b', teacher: 'Herr Vogel', lunch: [MIDDLE, EARLY, MIDDLE, EARLY, EARLY] },
    { name: '3a', teacher: 'Frau Engel', lunch: [MIDDLE, LATE, MIDDLE, LATE, MIDDLE] },
    { name: '3b', teacher: 'Herr Roth', lunch: [LATE, MIDDLE, LATE, MIDDLE, MIDDLE] },
    { name: '4a', teacher: 'Frau Lindner', lunch: [LATE, LATE, MIDDLE, LATE, MIDDLE] },
    { name: '4b', teacher: 'Herr Brandt', lunch: [LATE, LATE, LATE, MIDDLE, MIDDLE] },
  ],

  courses: [
    { name: 'Fußball', teacher: 'Herr Falk', day: 'Montag', start: '14:30', end: '15:30', note: 'Turnhalle' },
    { name: 'Basteln', teacher: 'Frau Neumann', day: 'Dienstag', start: '14:30', end: '15:30', note: 'Werkraum' },
    { name: 'Garten', teacher: 'Frau Winter', day: 'Dienstag', start: '14:30', end: '15:30', note: 'Schulgarten' },
    { name: 'Chor', teacher: 'Herr Roth', day: 'Mittwoch', start: '14:00', end: '14:45', note: 'Musikraum' },
    { name: 'Schach', teacher: 'Herr Brandt', day: 'Donnerstag', start: '14:30', end: '15:30', note: 'Raum 12' },
    { name: 'Leseclub', teacher: 'Frau Sommer', day: 'Freitag', start: '14:00', end: '14:45', note: 'Bücherei' },
  ],

  children: Object.entries(children)
    .flatMap(([className, list]) => list.map((child) => [className, ...child]))
    .map(([className, firstName, lastName, days, courses, rest], index) => {
      const number = String(index + 11);
      const relative = RELATIVES[index % RELATIVES.length];
      return {
        className,
        firstName,
        lastName,
        phone: `0221 4710 1${number}`,
        mobile: `0171 39200 ${number}`,
        emergencyContact: `${relative}, 0221 4710 2${number}`,
        pickupAuthorization: index % 3 === 2 ? `Eltern, ${relative}` : 'Eltern',
        week: days,
        courses,
        ...rest,
      };
    }),
};
