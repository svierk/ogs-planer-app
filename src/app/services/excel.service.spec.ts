import { TestBed } from '@angular/core/testing';
import { strFromU8, unzipSync } from 'fflate';
import { Child } from '../models/child';
import { ChildCourse } from '../models/child-course';
import { Class } from '../models/class';
import { ClassSchedule } from '../models/class-schedule';
import { Course } from '../models/course';
import { Days } from '../models/days';
import { EarlyCare } from '../models/early-care';
import { Homework } from '../models/homework';
import { Lunch } from '../models/lunch';
import { Pickup } from '../models/pickup';
import { ExcelService } from './excel.service';

const children: Child[] = [{ id: 123, firstName: 'test', lastName: 'child', classId: '123' }];
const classes: Class[] = [{ id: 123, name: '1a' }];
const classSchedules: ClassSchedule[] = [];
const courses: Course[] = [
  {
    id: 123,
    name: 'course',
    teacher: 'teacher',
    day: Days.Monday,
    start: 'start',
    end: 'end',
  },
];
const earlyCare: EarlyCare[] = [
  { id: 123, childId: 123, day: 'Montag', participation: 1, start: '1. Stunde', note: 'test note' },
];
const lunch: Lunch[] = [{ id: 123, childId: 123, day: 'Montag', participation: 1, note: 'note' }];
const homework: Homework[] = [{ id: 123, childId: 123, day: 'Montag', participation: 1, note: 'note' }];
const childCourses: ChildCourse[] = [{ id: 123, childId: 123, courseId: 123 }];
const pickup: Pickup[] = [
  { id: 123, childId: 123, day: 'Montag', pickupTime: '12:00', pickupType: 'Wird abgeholt', note: 'note' },
];

/** Reads the exported file back: the texts per row and the look of a cell. */
function readList(content: Uint8Array) {
  const files = unzipSync(content);
  const parse = (path: string) => new DOMParser().parseFromString(strFromU8(files[path]), 'application/xml');
  const sheet = parse('xl/worksheets/sheet1.xml');
  const styles = parse('xl/styles.xml');

  return {
    sheet,
    rows: [...sheet.querySelectorAll('row')].map((row) => [...row.querySelectorAll('c')].map((c) => c.textContent)),
    cell: (ref: string) => sheet.querySelector(`c[r="${ref}"]`)?.textContent,
    widths: [...sheet.querySelectorAll('col')].map((col) => Math.floor(Number(col.getAttribute('width')))),
    style: (ref: string) => {
      const index = Number(sheet.querySelector(`c[r="${ref}"]`)?.getAttribute('s'));
      const format = styles.querySelectorAll('cellXfs > xf')[index];
      const font = styles.querySelectorAll('fonts > font')[Number(format.getAttribute('fontId'))];
      const fill = styles.querySelectorAll('fills > fill')[Number(format.getAttribute('fillId'))];
      return {
        bold: font.querySelector('b') !== null,
        size: font.querySelector('sz')?.getAttribute('val'),
        fill: fill.querySelector('fgColor')?.getAttribute('rgb'),
        align: format.querySelector('alignment')?.getAttribute('horizontal'),
      };
    },
  };
}

describe('ExcelService', () => {
  let service: ExcelService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ExcelService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should export excel', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'export');

    // when
    service.export([{ test: 'test' }], 'file name', 'heading');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should show error toast for empty list', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'export');

    // when
    service.export([], '', '');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  it('should export activities excel', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'exportActivities');

    // when
    service.exportActivities({
      child: children[0],
      childClass: classes.find((c) => c.id === Number.parseInt(children[0]?.classId as string)),
      classSchedules: classSchedules,
      courses: courses,
      earlyCare: earlyCare.filter((item) => item.childId === children[0].id),
      lunch: lunch.filter((item) => item.childId === children[0].id),
      homework: homework.filter((item) => item.childId === children[0].id),
      childCourses: childCourses.filter((item) => item.childId === children[0].id),
      pickup: pickup.filter((item) => item.childId === children[0].id),
    });

    // then
    expect(service.exportActivities).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should show error toast for missing activities', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'exportActivities');

    // when
    service.exportActivities({});

    // then
    expect(service.exportActivities).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  it('should export excel with wide content', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'export');

    // when
    service.export([{ Spalte: 'Ein sehr langer Wert der breiter ist' }], 'file name', 'heading');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should export excel with empty values', () => {
    // given - optional columns are NULL in the database when nothing was entered
    const download = vi.spyOn(service, 'download').mockReturnValue();

    // when
    service.export([{ Name: 'test', Telefon: null, Mobil: undefined }], 'file name', 'heading');

    // then
    const list = readList(download.mock.lastCall![0] as Uint8Array);

    expect(list.cell('A3')).toBe('test');
    expect(list.cell('B2')).toBe('Telefon');
    expect(list.cell('B3')).toBeUndefined();
    expect(list.cell('C3')).toBeUndefined();
  });

  it('should keep the layout of the lists', () => {
    // given
    const download = vi.spyOn(service, 'download').mockReturnValue();
    const note = 'Kommt nur in geraden Wochen';

    // when
    service.export([{ Klasse: '1a', Telefon: '0151 234', Hinweis: note }], 'file name', 'Mittagessen Montag 1a');

    // then
    const { sheet, rows, widths, style } = readList(download.mock.lastCall![0] as Uint8Array);

    expect(rows).toEqual([['Mittagessen Montag 1a'], ['Klasse', 'Telefon', 'Hinweis'], ['1a', '0151 234', note]]);
    expect(widths).toEqual([15, 15, note.length]);
    expect(style('A1')).toEqual({ bold: false, size: '20', fill: undefined, align: 'center' });
    expect(style('C2')).toEqual({ bold: true, size: '11', fill: 'FF7AC9FF', align: undefined });
    expect(style('A3')).toEqual({ bold: false, size: '11', fill: undefined, align: undefined });
    expect(sheet.querySelector('row')?.getAttribute('ht')).toBe('50');
    expect(sheet.querySelector('mergeCell')?.getAttribute('ref')).toBe('A1:C1');
    // Phone numbers are texts, which excel would mark as an error
    expect(sheet.querySelector('ignoredError')?.getAttribute('sqref')).toBe('A1:C3');
  });

  it('should list the activities of a child per day', () => {
    // given
    const download = vi.spyOn(service, 'download').mockReturnValue();

    // when
    service.exportActivities({
      child: children[0],
      childClass: classes[0],
      classSchedules: [{ classId: 123, day: 'Montag', lunchTime: '12:15', homeworkTime: '14:00' }],
      courses,
      earlyCare,
      lunch,
      homework,
      childCourses,
      pickup,
    });

    // then
    const [content, fileName] = download.mock.lastCall as [Uint8Array, string];
    const { rows } = readList(content);

    expect(fileName).toBe('Aktivitäten_test_child');
    expect(rows.map((row) => row.slice(0, 3))).toEqual([
      ['test child'],
      ['', 'Montag', 'Dienstag'],
      ['Frühbetreuung', 'Ja (1. Stunde)', 'Nein'],
      ['- Notiz', 'test note', ' '],
      ['Mittagessen', 'Ja (12:15 Uhr)', 'Nein'],
      ['- Notiz', 'note', ' '],
      ['Hausaufgaben', 'Ja (14:00 Uhr)', 'Nein'],
      ['- Notiz', 'note', ' '],
      ['Kurse', 'course (start Uhr)', '-'],
      ['Abholung', 'Wird abgeholt (12:00 Uhr)', '-'],
      ['- Notiz', 'note', ' '],
    ]);
  });

  it('should export activities excel without class schedules', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'exportActivities');

    // when
    service.exportActivities({
      child: children[0],
      childClass: classes.find((c) => c.id === Number.parseInt(children[0]?.classId as string)),
      courses: courses,
      earlyCare: earlyCare.filter((item) => item.childId === children[0].id),
      lunch: lunch.filter((item) => item.childId === children[0].id),
      homework: homework.filter((item) => item.childId === children[0].id),
      childCourses: childCourses.filter((item) => item.childId === children[0].id),
      pickup: pickup.filter((item) => item.childId === children[0].id),
    });

    // then
    expect(service.exportActivities).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should show error toast for missing class assignment', () => {
    // given
    vi.spyOn(service, 'download').mockReturnValue();
    vi.spyOn(service, 'exportActivities');

    // when
    service.exportActivities({
      child: children[0],
      childClass: undefined,
      classSchedules: classSchedules,
      courses: courses,
      earlyCare: earlyCare.filter((item) => item.childId === children[0].id),
      lunch: lunch.filter((item) => item.childId === children[0].id),
      homework: homework.filter((item) => item.childId === children[0].id),
      childCourses: childCourses.filter((item) => item.childId === children[0].id),
      pickup: pickup.filter((item) => item.childId === children[0].id),
    });

    // then
    expect(service.exportActivities).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  describe('download', () => {
    // Electron asks for the target of the download and suggests the name of the link.
    let link: { download: string; href: string } | undefined;

    beforeEach(() => {
      vi.useFakeTimers();
      link = undefined;
      URL.createObjectURL = vi.fn(() => 'blob:list');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        link = { download: this.download, href: this.href };
      });
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('should sanitize a file name that windows would reject', () => {
      // when - "1/2 a" is a class name a user can actually type
      service.download(new Uint8Array(), 'Mittagessen_2026_Juli_Montag_1/2 a');

      // then
      expect(link?.download).toBe('Mittagessen_2026_Juli_Montag_1_2 a.xlsx');
    });

    it('should keep the name relative so electron prompts for the target', () => {
      // when
      service.download(new Uint8Array(), 'Kurse');

      // then
      expect(link).toEqual({ download: 'Kurse.xlsx', href: 'blob:list' });
    });

    it('should release the file only after the download has started', () => {
      // when
      service.download(new Uint8Array(), 'Kurse');

      // then
      expect(URL.revokeObjectURL).not.toHaveBeenCalled();
      vi.runAllTimers();

      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:list');
    });
  });
});
