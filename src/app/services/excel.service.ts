import { Injectable, inject } from '@angular/core';
import { ActivityTypes } from '../models/activity-types';
import { Child } from '../models/child';
import { ChildCourse } from '../models/child-course';
import { ClassSchedule } from '../models/class-schedule';
import { Course } from '../models/course';
import { Days } from '../models/days';
import { EarlyCare } from '../models/early-care';
import { Homework } from '../models/homework';
import { Lunch } from '../models/lunch';
import { Pickup } from '../models/pickup';
import { sanitizeFileName } from '../utils/file-name';
import { CellStyle, CellValue, writeWorkbook } from '../utils/xlsx-writer';
import { ToastService } from './toast.service';

const EXCEL_EXTENSION = '.xlsx';
const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const HEADING_HEIGHT = 50;
const HEADING_STYLE: CellStyle = { size: 20, centered: true };
const HEADER_STYLE: CellStyle = { bold: true, fill: '7AC9FF' };
const MIN_COLUMN_WIDTH = 15;

@Injectable({
  providedIn: 'root',
})
export class ExcelService {
  readonly toastService = inject(ToastService);

  export(element: Record<string, CellValue>[], fileName: string, heading: string) {
    if (!element || element.length === 0) {
      this.toastService.showErrorToast('Erstellen fehlgeschlagen', 'Liste würde keine Einträge enthalten.');
      return;
    }

    const columns = Object.keys(element[0]);
    const rows = element.map((item) => columns.map((column) => item[column]));
    this.download(this.createList(heading, columns, rows), fileName);
  }

  exportActivities(data: any) {
    if (!data?.earlyCare?.length) {
      this.toastService.showErrorToast('Download fehlgeschlagen', 'Es wurden noch keine Aktivitäten gespeichert.');
      return;
    }

    if (!data?.childClass) {
      this.toastService.showErrorToast('Download fehlgeschlagen', 'Es wurde noch keine Klasse zugewiesen.');
      return;
    }

    // prepare data
    const child: Child = data.child;
    const classSchedules: ClassSchedule[] = data.classSchedules ?? [];
    const courses: Course[] = data.courses;
    const earlyCare: EarlyCare[] = data.earlyCare;
    const lunch: Lunch[] = data.lunch;
    const homework: Homework[] = data.homework;
    const childCourses: ChildCourse[] = data.childCourses;
    const pickup: Pickup[] = data.pickup;
    const selectedCourseIds = new Set<number>(childCourses.map((c) => c.courseId));
    const selectedCourses = courses.filter((course) => selectedCourseIds.has(course.id as number));

    // Helpers to look up data by German day name
    const ec = (day: string) => earlyCare.find((i) => i.day === day);
    const lu = (day: string) => lunch.find((i) => i.day === day);
    const hw = (day: string) => homework.find((i) => i.day === day);
    const pu = (day: string) => pickup.find((i) => i.day === day);
    const cs = (day: string) => classSchedules.find((i) => i.day === day);

    const rows = [
      this.buildParticipationRow(ActivityTypes.EarlyCare, ec, (day) => `Ja (${ec(day)?.start})`),
      this.buildNoteRow(ec),
      this.buildParticipationRow(ActivityTypes.Lunch, lu, (day) => `Ja (${cs(day)?.lunchTime} Uhr)`),
      this.buildNoteRow(lu),
      this.buildParticipationRow(ActivityTypes.Homework, hw, (day) => `Ja (${cs(day)?.homeworkTime} Uhr)`),
      this.buildNoteRow(hw),
      [ActivityTypes.Courses, ...Object.values(Days).map((day) => this.getCoursesByDay(selectedCourses, day))],
      this.buildPickupRow(pu),
      this.buildNoteRow(pu),
    ];

    this.download(
      this.createList(`${child.firstName} ${child.lastName}`, ['', ...Object.values(Days)], rows),
      `Aktivitäten_${child.firstName}_${child.lastName}`
    );
  }

  /**
   * Hands the file to the browser download path (`<a download>`). Electron turns
   * that into its own native save dialog, which is where the user picks the
   * target directory - so this must stay a bare file name. An absolute path
   * would end up *inside* the name, because Chromium replaces the separators in
   * a download attribute.
   */
  download(content: Uint8Array<ArrayBuffer>, fileName: string) {
    const url = URL.createObjectURL(new Blob([content], { type: EXCEL_TYPE }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeFileName(fileName)}${EXCEL_EXTENSION}`;
    link.click();
    // The download reads the file only after the click has been handled
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  /** A sheet with a heading across all columns and a colored header above the rows. */
  private createList(heading: string, header: string[], rows: CellValue[][]) {
    const columnWidths = header.map((_, i) =>
      rows.reduce((width, row) => Math.max(width, `${row[i] ?? ''}`.length), MIN_COLUMN_WIDTH)
    );
    return writeWorkbook({
      name: 'Liste',
      columnWidths,
      rows: [
        { values: [heading], style: HEADING_STYLE, height: HEADING_HEIGHT, merged: true },
        { values: header, style: HEADER_STYLE },
        ...rows.map((values) => ({ values })),
      ],
    });
  }

  private buildParticipationRow(
    label: string,
    lookup: (day: string) => { participation?: number } | undefined,
    getInfo: (day: string) => string
  ): string[] {
    return [label, ...Object.values(Days).map((day) => (lookup(day)?.participation ? getInfo(day) : 'Nein'))];
  }

  private buildNoteRow(lookup: (day: string) => { note?: string } | undefined): string[] {
    return ['- Notiz', ...Object.values(Days).map((day) => lookup(day)?.note ?? ' ')];
  }

  private buildPickupRow(pu: (day: string) => { pickupTime?: string; pickupType?: string } | undefined): string[] {
    return [
      ActivityTypes.Pickup,
      ...Object.values(Days).map((day) => {
        const entry = pu(day);
        return entry?.pickupTime ? `${entry.pickupType} (${entry.pickupTime} Uhr)` : '-';
      }),
    ];
  }

  private getCoursesByDay(courses: Course[], day: Days) {
    const coursesForDay = courses.filter((course) => {
      return course.day === day;
    });
    const result = coursesForDay.map((course) => `${course.name} (${course.start} Uhr)`).join(', ');
    if (coursesForDay.length === 0) return '-';
    return result;
  }
}
