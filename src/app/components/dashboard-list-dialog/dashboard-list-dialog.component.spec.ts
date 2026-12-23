import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { ActivityTypes } from 'src/app/models/activity-types';
import { Child } from 'src/app/models/child';
import { ChildCourse } from 'src/app/models/child-course';
import { Class } from 'src/app/models/class';
import { ClassSchedule } from 'src/app/models/class-schedule';
import { Course } from 'src/app/models/course';
import { Days } from 'src/app/models/days';
import { EarlyCare } from 'src/app/models/early-care';
import { Homework } from 'src/app/models/homework';
import { InformationTypes } from 'src/app/models/information-types';
import { Lunch } from 'src/app/models/lunch';
import { Pickup } from 'src/app/models/pickup';
import { DbService } from 'src/app/services/db.service';
import { ExcelService } from 'src/app/services/excel.service';
import { DashboardListDialogComponent } from './dashboard-list-dialog.component';

const children: Child[] = [{ id: 123, firstName: 'test', lastName: 'child', classId: '123' }];
const classes: Class[] = [{ id: 123, name: '1a' }];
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
const classSchedules: ClassSchedule[] = [
  { id: 1, classId: 123, day: 'Montag', lunchTime: '12:00', homeworkTime: '13:00' },
];
const earlyCare: EarlyCare[] = [
  { id: 123, childId: 123, day: 'Montag', participation: 1, start: '1. Stunde', note: 'note' },
];
const lunch: Lunch[] = [{ id: 123, childId: 123, day: 'Montag', participation: 1, note: 'note' }];
const homework: Homework[] = [{ id: 123, childId: 123, day: 'Montag', participation: 1, note: 'note' }];
const childCourses: ChildCourse[] = [{ id: 123, childId: 123, courseId: 123 }];
const pickup: Pickup[] = [
  { id: 123, childId: 123, day: 'Montag', pickupTime: '12:00', pickupType: 'Wird abgeholt', note: 'note' },
];

describe('DashboardListDialogComponent', () => {
  let component: DashboardListDialogComponent;
  let fixture: ComponentFixture<DashboardListDialogComponent>;

  beforeEach(() => {
    const excelService: Partial<ExcelService> = {
      export: vi.fn().mockName('export'),
    };

    TestBed.configureTestingModule({
      imports: [
        BrowserAnimationsModule,
        MatDialogModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        DashboardListDialogComponent,
      ],
      providers: [
        {
          provide: MatDialogRef,
          useFactory: () => ({
            close: vi.fn().mockName('MatDialogRef.close'),
            afterClosed: vi.fn().mockName('MatDialogRef.afterClosed'),
          }),
        },
        {
          provide: MAT_DIALOG_DATA,
          useValue: null,
        },
        { provide: ExcelService, useValue: excelService },
        DbService,
      ],
    });
    fixture = TestBed.createComponent(DashboardListDialogComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('lists', () => {
    const DATES = { '04.01.2027': '', '11.01.2027': '', '18.01.2027': '', '25.01.2027': '' };
    const NAME = { Klasse: '1a', Name: 'child', Vorname: 'test' };
    const CONTACT = { Telefon: undefined, Mobil: undefined };

    const create = (type: ActivityTypes | InformationTypes, selection: object = {}, data: object = {}) => {
      Object.assign(component, {
        type,
        // The second child belongs to no class and does not take part in anything.
        children: [...children, { id: 456, firstName: 'other', lastName: 'child' }],
        classes: [...classes, { id: 456, name: '1b' }],
        classSchedules,
        courses,
        earlyCare,
        lunch,
        homework,
        childCourses,
        pickup,
        ...data,
      });
      fixture.detectChanges();
      component.listForm.patchValue({ monthSelect: 0, yearSelect: 2027, ...selection });
      fixture.debugElement.nativeElement.querySelector('button[type="submit"]').click();
      const [rows, fileName, heading] = vi.mocked(TestBed.inject(ExcelService).export as Mock).mock.lastCall!;
      return { rows, fileName, heading };
    };

    it('should contain the early care', () => {
      expect(create(ActivityTypes.EarlyCare)).toEqual({
        rows: [{ ...NAME, Beginn: '1. Stunde', Hinweis: 'note', ...DATES }],
        fileName: 'Frühbetreuung_2027_Januar_Montag',
        heading: 'Frühbetreuung Montag  ',
      });
    });

    it('should contain the lunch with the time of the class', () => {
      expect(create(ActivityTypes.Lunch)).toEqual({
        rows: [{ ...NAME, Hinweis: 'note', ...DATES }],
        fileName: 'Mittagessen_2027_Januar_Montag_1a',
        heading: 'Mittagessen Montag 1a 12:00',
      });
    });

    it('should contain the homework with the time of the class', () => {
      expect(create(ActivityTypes.Homework)).toEqual({
        rows: [{ ...NAME, Bemerkung: 'note', ...DATES }],
        fileName: 'Hausaufgaben_2027_Januar_Montag_1a',
        heading: 'Hausaufgaben Montag 1a 13:00',
      });
    });

    it('should contain the course on its own day', () => {
      expect(create(ActivityTypes.Courses, { daySelect: 3 })).toEqual({
        rows: [{ ...NAME, ...DATES }],
        fileName: 'Kursliste_2027_Januar_Montag_course',
        heading: 'Kursliste course | Montag start - end | teacher',
      });
    });

    it('should contain the pickup', () => {
      expect(create(ActivityTypes.Pickup, { classSelect: 123 })).toEqual({
        rows: [{ ...NAME, Uhrzeit: '12:00', Abholung: 'Wird abgeholt', Hinweis: 'note', ...DATES }],
        fileName: 'Abholung_2027_Januar_Montag_1a',
        heading: 'Abholung Montag 1a ',
      });
    });

    it('should contain the emergency contacts of all classes', () => {
      expect(create(InformationTypes.EmergencyContacts)).toEqual({
        rows: [
          { ...NAME, ...CONTACT, Notfallkontakt: undefined },
          { Klasse: '', Name: 'child', Vorname: 'other', ...CONTACT, Notfallkontakt: undefined },
        ],
        fileName: 'Notfallkontakte',
        heading: 'Notfallkontakte ',
      });
    });

    it('should contain the pickup authorizations of one class', () => {
      expect(create(InformationTypes.PickupAuthorizations, { classSelect: 123 })).toEqual({
        rows: [{ ...NAME, ...CONTACT, Abholberechtigung: undefined }],
        fileName: 'Abholberechtigungen_1a',
        heading: 'Abholberechtigungen 1a',
      });
    });

    it('should contain the allergies of one class', () => {
      expect(create(InformationTypes.Allergies, { classSelect: 123 })).toEqual({
        rows: [{ ...NAME, ...CONTACT, Allergien: undefined }],
        fileName: 'Allergien_1a',
        heading: 'Allergien 1a',
      });
    });

    it('should be empty for a day without participants', () => {
      expect(create(ActivityTypes.Lunch, { daySelect: 2 }).rows).toEqual([]);
    });

    it('should leave the note empty if there is none', () => {
      const entry = { id: 123, childId: 123, day: 'Montag', participation: 1 };
      const data = {
        earlyCare: [{ ...entry, start: '1. Stunde' }],
        lunch: [entry],
        homework: [entry],
        pickup: [{ ...entry, pickupTime: '12:00', pickupType: 'Wird abgeholt' }],
      };

      expect(create(ActivityTypes.EarlyCare, {}, data).rows[0].Hinweis).toBe('');
      expect(create(ActivityTypes.Lunch, { classSelect: 123 }, data).rows[0].Hinweis).toBe('');
      expect(create(ActivityTypes.Homework, { classSelect: 123 }, data).rows[0].Bemerkung).toBe('');
      expect(create(ActivityTypes.Pickup, {}, data).rows[0].Hinweis).toBe('');
    });

    it('should not contain a child that does not take part', () => {
      const entry = { id: 123, childId: 123, day: 'Montag', participation: 0 };
      const data = { earlyCare: [{ ...entry, start: '1. Stunde' }], lunch: [entry], homework: [entry] };

      expect(create(ActivityTypes.EarlyCare, {}, data).rows).toEqual([]);
      expect(create(ActivityTypes.Lunch, { classSelect: 123 }, data).rows).toEqual([]);
      expect(create(ActivityTypes.Homework, { classSelect: 123 }, data).rows).toEqual([]);
    });

    it('should not contain a pickup without a time', () => {
      const data = { pickup: [{ id: 123, childId: 123, day: 'Montag' }] };

      expect(create(ActivityTypes.Pickup, {}, data).rows).toEqual([]);
    });

    it('should not contain any lunch as long as there is no class', () => {
      expect(create(ActivityTypes.Lunch, {}, { classes: [] }).rows).toEqual([]);
    });
  });

  describe('date selection', () => {
    const exportWith = (selection: { monthSelect?: number; yearSelect?: number }) => {
      component.children = children;
      component.classes = classes;
      component.earlyCare = earlyCare;
      component.type = ActivityTypes.EarlyCare;
      fixture.detectChanges();
      component.listForm.patchValue(selection);
      component.submit();
      const [rows, fileName] = vi.mocked(TestBed.inject(ExcelService).export as Mock).mock.lastCall as [
        object[],
        string,
      ];
      return { fileName, dates: Object.keys(rows[0]).filter((key) => /^\d/.test(key)) };
    };

    it('should preselect the current month and year', () => {
      // when
      fixture.detectChanges();

      // then
      const today = new Date();

      expect(component.listForm.value.monthSelect).toBe(today.getMonth());
      expect(component.listForm.value.yearSelect).toBe(today.getFullYear());
    });

    it('should offer the previous, current and next year', () => {
      // when
      fixture.detectChanges();

      // then
      const year = new Date().getFullYear();

      expect(component.years).toEqual([year - 1, year, year + 1]);
    });

    it('should create the list for the selected year', () => {
      // when - January 2027 has its Mondays on 4, 11, 18 and 25
      const { fileName, dates } = exportWith({ monthSelect: 0, yearSelect: 2027 });

      // then
      expect(dates).toEqual(['04.01.2027', '11.01.2027', '18.01.2027', '25.01.2027']);
      expect(fileName).toBe('Frühbetreuung_2027_Januar_Montag');
    });
  });
});
