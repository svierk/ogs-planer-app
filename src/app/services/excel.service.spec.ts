import { TestBed } from '@angular/core/testing';
import * as XLSX from 'xlsx-js-style';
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

describe('ExcelService', () => {
  let service: ExcelService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ExcelService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should export excel', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'export').and.callThrough();

    // when
    await service.export([{ test: 'test' }], 'file name', 'heading');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should show error toast for empty list', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'export').and.callThrough();

    // when
    await service.export([], '', '');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  it('should export activities excel', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'exportActivities').and.callThrough();

    // when
    await service.exportActivities({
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

  it('should show error toast for missing activities', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'exportActivities').and.callThrough();

    // when
    await service.exportActivities({});

    // then
    expect(service.exportActivities).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  it('should export excel with wide content', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'export').and.callThrough();

    // when
    await service.export([{ Spalte: 'Ein sehr langer Wert der breiter ist' }], 'file name', 'heading');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should export excel with empty values', async () => {
    // given - optional columns are NULL in the database when nothing was entered
    const download = spyOn(service, 'download');

    // when
    await service.export([{ Name: 'test', Telefon: null, Mobil: undefined }], 'file name', 'heading');

    // then
    expect(download).toHaveBeenCalledTimes(1);
    const sheet = download.calls.mostRecent().args[0].Sheets['Liste'];

    expect(sheet['A3'].v).toBe('test');
    expect(sheet['B2'].v).toBe('Telefon');
    expect(sheet['B3']?.v ?? '').toBe('');
  });

  it('should export activities excel without class schedules', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'exportActivities').and.callThrough();

    // when
    await service.exportActivities({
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

  it('should show error toast for missing class assignment', async () => {
    // given
    spyOn(service, 'download');
    spyOn(service, 'exportActivities').and.callThrough();

    // when
    await service.exportActivities({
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
    // A module namespace is frozen - spyOn cannot replace writeFile. Without `fs` it takes the browser download path and
    // clicks an <a download>, so intercept that click: its `download`
    // attribute is exactly the name the user ends up seeing.
    let downloadName: string | undefined;

    const workbookWithSheet = () => {
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['test']]), 'Liste');
      return workbook;
    };

    beforeEach(() => {
      downloadName = undefined;
      spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function (this: HTMLAnchorElement) {
        downloadName = this.download;
      });
    });

    it('should sanitize a file name that windows would reject', async () => {
      // when - "1/2 a" is a class name a user can actually type
      await service.download(workbookWithSheet(), 'Mittagessen_2026_Juli_Montag_1/2 a');

      // then
      expect(downloadName).toBe('Mittagessen_2026_Juli_Montag_1_2 a.xlsx');
    });

    it('should keep the name relative so electron prompts for the target', async () => {
      // when
      await service.download(workbookWithSheet(), 'Kurse');

      // then
      expect(downloadName).toBe('Kurse.xlsx');
    });
  });
});
