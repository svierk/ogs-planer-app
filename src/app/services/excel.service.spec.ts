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
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'export');

    // when
    await service.export([{ test: 'test' }], 'file name', 'heading');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should show error toast for empty list', async () => {
    // given
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'export');

    // when
    await service.export([], '', '');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  it('should export activities excel', async () => {
    // given
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'exportActivities');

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
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'exportActivities');

    // when
    await service.exportActivities({});

    // then
    expect(service.exportActivities).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(0);
  });

  it('should export excel with wide content', async () => {
    // given
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'export');

    // when
    await service.export([{ Spalte: 'Ein sehr langer Wert der breiter ist' }], 'file name', 'heading');

    // then
    expect(service.export).toHaveBeenCalledTimes(1);
    expect(service.download).toHaveBeenCalledTimes(1);
  });

  it('should export excel with empty values', async () => {
    // given - optional columns are NULL in the database when nothing was entered
    const download = vi.spyOn(service, 'download').mockResolvedValue();

    // when
    await service.export([{ Name: 'test', Telefon: null, Mobil: undefined }], 'file name', 'heading');

    // then
    expect(download).toHaveBeenCalledTimes(1);
    const sheet = download.mock.lastCall![0].Sheets['Liste'];

    expect(sheet['A3'].v).toBe('test');
    expect(sheet['B2'].v).toBe('Telefon');
    expect(sheet['B3']?.v ?? '').toBe('');
  });

  it('should export activities excel without class schedules', async () => {
    // given
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'exportActivities');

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
    vi.spyOn(service, 'download').mockResolvedValue();
    vi.spyOn(service, 'exportActivities');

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
    // In the app the library hands the file to the browser, in Node.js it would
    // write it to the disk. The name it gets is the one the user ends up seeing.
    const writeFile = vi.fn();

    beforeEach(() => {
      writeFile.mockClear();
      vi.spyOn(service, 'loadXlsx').mockResolvedValue({ utils: XLSX.utils, writeFile });
    });

    it('should sanitize a file name that windows would reject', async () => {
      // when - "1/2 a" is a class name a user can actually type
      await service.download(XLSX.utils.book_new(), 'Mittagessen_2026_Juli_Montag_1/2 a');

      // then
      expect(writeFile.mock.lastCall?.[1]).toBe('Mittagessen_2026_Juli_Montag_1_2 a.xlsx');
    });

    it('should keep the name relative so electron prompts for the target', async () => {
      // when
      await service.download(XLSX.utils.book_new(), 'Kurse');

      // then
      expect(writeFile.mock.lastCall?.[1]).toBe('Kurse.xlsx');
    });
  });
});
