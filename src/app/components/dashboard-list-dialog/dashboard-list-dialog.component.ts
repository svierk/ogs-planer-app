import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogConfig,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
  MatDialogClose,
} from '@angular/material/dialog';
import { ActivityTypes } from 'src/app/models/activity-types';
import { Child } from 'src/app/models/child';
import { ChildCourse } from 'src/app/models/child-course';
import { Class } from 'src/app/models/class';
import { ClassSchedule } from 'src/app/models/class-schedule';
import { Course } from 'src/app/models/course';
import { EarlyCare } from 'src/app/models/early-care';
import { Homework } from 'src/app/models/homework';
import { InformationTypes } from 'src/app/models/information-types';
import { Lunch } from 'src/app/models/lunch';
import { Pickup } from 'src/app/models/pickup';
import { DbService } from 'src/app/services/db.service';
import { ExcelService } from 'src/app/services/excel.service';
import { CellValue } from 'src/app/utils/xlsx-writer';
import { ChildrenCreateUpdateDialogComponent } from '../children-create-update-dialog/children-create-update-dialog.component';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatButton } from '@angular/material/button';

const MONTHS = [
  { label: 'Januar', value: 0 },
  { label: 'Februar', value: 1 },
  { label: 'März', value: 2 },
  { label: 'April', value: 3 },
  { label: 'Mai', value: 4 },
  { label: 'Juni', value: 5 },
  { label: 'Juli', value: 6 },
  { label: 'August', value: 7 },
  { label: 'September', value: 8 },
  { label: 'Oktober', value: 9 },
  { label: 'November', value: 10 },
  { label: 'Dezember', value: 11 },
];

const DAYS = [
  { label: 'Montag', value: 1, translation: 'Monday' },
  { label: 'Dienstag', value: 2, translation: 'Tuesday' },
  { label: 'Mittwoch', value: 3, translation: 'Wednesday' },
  { label: 'Donnerstag', value: 4, translation: 'Thursday' },
  { label: 'Freitag', value: 5, translation: 'Friday' },
];

interface ListSelection {
  monthSelect: number;
  daySelect: number;
  classSelect?: number | '';
  courseSelect: number | '';
}

@Component({
  selector: 'ogs-dashboard-list-dialog',
  templateUrl: './dashboard-list-dialog.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatDialogTitle,
    CdkScrollable,
    MatDialogContent,
    MatFormField,
    MatLabel,
    MatSelect,
    MatOption,
    MatDialogActions,
    MatButton,
    MatDialogClose,
  ],
})
export class DashboardListDialogComponent implements OnInit {
  dbService = inject(DbService);
  readonly excelService = inject(ExcelService);
  dialogRef = inject<MatDialogRef<ChildrenCreateUpdateDialogComponent>>(MatDialogRef);
  readonly fb = inject(FormBuilder);

  children: Child[] = [];
  classes: Class[] = [];
  classSchedules: ClassSchedule[] = [];
  courses: Course[] = [];
  earlyCare: EarlyCare[] = [];
  lunch: Lunch[] = [];
  homework: Homework[] = [];
  childCourses: ChildCourse[] = [];
  pickup: Pickup[] = [];
  type: ActivityTypes | InformationTypes;
  listForm!: FormGroup;
  months = MONTHS;
  years: number[] = [];
  days = DAYS;
  ActivityTypes = ActivityTypes;
  InformationTypes = InformationTypes;

  constructor() {
    const data = inject<MatDialogConfig>(MAT_DIALOG_DATA);

    this.type = data as unknown as ActivityTypes | InformationTypes;
    this.dbService.children.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.children = value;
    });
    this.dbService.classes.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.classes = value;
      this.classes.sort((a, b) => a.name.localeCompare(b.name));
    });
    this.dbService.classSchedules.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.classSchedules = value;
    });
    this.dbService.courses.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.courses = value;
    });
    this.dbService.earlyCare.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.earlyCare = value;
    });
    this.dbService.lunch.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.lunch = value;
    });
    this.dbService.homework.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.homework = value;
    });
    this.dbService.childCourses.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.childCourses = value;
    });
    this.dbService.pickup.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.pickup = value;
    });
  }

  private get selectedYear(): number {
    return this.listForm.get('yearSelect')?.value as number;
  }

  ngOnInit() {
    this.init();
  }

  closeDialog() {
    this.dialogRef.close();
  }

  isInformationType(value: any): value is InformationTypes {
    return typeof value === 'string' && Object.values(InformationTypes).includes(value as InformationTypes);
  }

  submit() {
    if (!this.listForm.valid || !this.type) return;

    const { monthSelect, daySelect, classSelect, courseSelect } = this.listForm.getRawValue() as ListSelection;
    const course = this.type === ActivityTypes.Courses ? this.courses.find(({ id }) => id === courseSelect) : undefined;
    const selectedClass = this.classes.find(({ id }) => id === classSelect);
    const day = DAYS.find(({ label, value }) => (course ? label === (course.day as string) : value === daySelect));
    const dates = this.isInformationType(this.type) ? [] : this.getSpecificDaysOfMonth(monthSelect, day?.value);

    const rows = this.children
      .filter((child) => this.isSelected(child, selectedClass, course))
      .map((child) => ({ child, details: this.getDetails(child, day?.label) }))
      .filter(({ details }) => details !== undefined)
      .map(({ child, details }) => ({
        Klasse: this.classes.find(({ id }) => id === Number(child.classId))?.name ?? '',
        Name: child.lastName,
        Vorname: child.firstName,
        ...details,
        ...Object.fromEntries(dates.map((date) => [date, ''])),
      }));

    this.excelService.export(
      rows,
      this.getFileName(monthSelect, day?.label, selectedClass, course),
      this.getFileHeading(day?.label, selectedClass, course)
    );
    this.closeDialog();
  }

  private init() {
    const today = new Date();
    const year = today.getFullYear();
    this.years = [year - 1, year, year + 1];

    this.listForm = this.fb.group({
      monthSelect: this.fb.control(today.getMonth(), []),
      yearSelect: this.fb.control(year, []),
      daySelect: this.fb.control(1, []),
      classSelect: this.fb.control(
        this.type === ActivityTypes.Lunch || this.type === ActivityTypes.Homework ? this.classes[0]?.id : '',
        []
      ),
      courseSelect: this.fb.control(this.courses[0]?.id ?? '', []),
    });
  }

  private isSelected(child: Child, selectedClass?: Class, course?: Course): boolean {
    if (this.type === ActivityTypes.Courses) {
      return this.childCourses.some(({ childId, courseId }) => childId === child.id && courseId === course?.id);
    }

    // The times of these two depend on the class, so there is no list for all classes.
    const needsClass = this.type === ActivityTypes.Lunch || this.type === ActivityTypes.Homework;
    return selectedClass ? Number(child.classId) === selectedClass.id : !needsClass;
  }

  /** The columns that differ between the lists, or undefined if the child does not take part. */
  private getDetails(child: Child, day?: string): Record<string, CellValue> | undefined {
    const find = <T extends { childId: number; day: string }>(items: T[]) =>
      items.find((item) => item.childId === child.id && item.day === day);
    const contact = { Telefon: child.phone, Mobil: child.mobile };

    switch (this.type) {
      case ActivityTypes.EarlyCare: {
        const entry = find(this.earlyCare);
        return entry?.participation === 1 ? { Beginn: entry.start, Hinweis: entry.note ?? '' } : undefined;
      }
      case ActivityTypes.Lunch: {
        const entry = find(this.lunch);
        return entry?.participation === 1 ? { Hinweis: entry.note ?? '' } : undefined;
      }
      case ActivityTypes.Homework: {
        const entry = find(this.homework);
        return entry?.participation === 1 ? { Bemerkung: entry.note ?? '' } : undefined;
      }
      case ActivityTypes.Pickup: {
        const entry = find(this.pickup);
        return entry?.pickupTime
          ? { Uhrzeit: entry.pickupTime, Abholung: entry.pickupType, Hinweis: entry.note ?? '' }
          : undefined;
      }
      case InformationTypes.EmergencyContacts:
        return { ...contact, Notfallkontakt: child.emergencyContact };
      case InformationTypes.PickupAuthorizations:
        return { ...contact, Abholberechtigung: child.pickupAuthorization };
      case InformationTypes.Allergies:
        return { ...contact, Allergien: child.allergies };
      default:
        return {};
    }
  }

  private getSpecificDaysOfMonth(month: number, day?: number) {
    const date = new Date(this.selectedYear, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      if (date.getDay() === day) days.push(this.formatDate(new Date(date)));
      date.setDate(date.getDate() + 1);
    }

    return days;
  }

  private formatDate(input: Date) {
    const year = input.getFullYear();
    let date, month;
    date = input.getDate();
    month = input.getMonth() + 1;

    date = date.toString().padStart(2, '0');
    month = month.toString().padStart(2, '0');

    return `${date}.${month}.${year}`;
  }

  private getFileName(month: number, day?: string, selectedClass?: Class, course?: Course): string {
    const parts = this.isInformationType(this.type)
      ? [this.type]
      : [
          this.type === ActivityTypes.Courses ? 'Kursliste' : this.type,
          this.selectedYear,
          MONTHS.find(({ value }) => value === month)?.label,
          day,
        ];
    const name = this.type === ActivityTypes.Courses ? course?.name : selectedClass?.name;
    return [...parts, ...(name ? [name] : [])].join('_');
  }

  private getFileHeading(day?: string, selectedClass?: Class, course?: Course): string {
    const className = selectedClass?.name ?? '';
    if (this.isInformationType(this.type)) return `${this.type} ${className}`;
    if (this.type === ActivityTypes.Courses) {
      return `Kursliste ${course?.name} | ${day} ${course?.start} - ${course?.end} | ${course?.teacher}`;
    }

    const schedule = this.classSchedules.find((item) => item.classId === selectedClass?.id && item.day === day);
    const time = { [ActivityTypes.Lunch]: schedule?.lunchTime, [ActivityTypes.Homework]: schedule?.homeworkTime };
    return `${this.type} ${day} ${className} ${time[this.type as keyof typeof time] ?? ''}`;
  }
}
