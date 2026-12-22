import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Child } from 'src/app/models/child';
import { ChildCourse } from 'src/app/models/child-course';
import { Class } from 'src/app/models/class';
import { ClassSchedule } from 'src/app/models/class-schedule';
import { Course } from 'src/app/models/course';
import { EarlyCare } from 'src/app/models/early-care';
import { Homework } from 'src/app/models/homework';
import { Lunch } from 'src/app/models/lunch';
import { Pickup } from 'src/app/models/pickup';
import { DbService } from 'src/app/services/db.service';
import { ExcelService } from 'src/app/services/excel.service';
import { ChildrenActivitiesActionComponent } from '../children-activities-action/children-activities-action.component';
import { ChildrenCreateUpdateActionComponent } from '../children-create-update-action/children-create-update-action.component';
import { DataTableComponent, TableColumn } from '../data-table/data-table.component';
import { DeleteActionComponent } from '../delete-action/delete-action.component';

@Component({
  selector: 'ogs-children-table',
  templateUrl: './children-table.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DataTableComponent,
    ChildrenActivitiesActionComponent,
    ChildrenCreateUpdateActionComponent,
    DeleteActionComponent,
    MatIconButton,
    MatIcon,
  ],
})
export class ChildrenTableComponent implements OnInit {
  readonly dbService = inject(DbService);
  readonly excelService = inject(ExcelService);
  readonly cdr = inject(ChangeDetectorRef);
  readonly destroyRef = inject(DestroyRef);
  readonly columns: TableColumn<Child>[] = [
    { key: 'firstName', label: 'Vorname' },
    { key: 'lastName', label: 'Nachname' },
    { key: 'phone', label: 'Telefon' },
    { key: 'mobile', label: 'Mobil' },
    { key: 'emergencyContact', label: 'Notfallkontakt' },
    {
      key: 'classId',
      label: 'Klasse',
      text: ({ classId }) => this.classes.find(({ id }) => id === Number(classId))?.name,
    },
  ];
  children: Child[] = [];
  classes: Class[] = [];
  classSchedules: ClassSchedule[] = [];
  courses!: Course[];
  earlyCare!: EarlyCare[];
  lunch!: Lunch[];
  homework!: Homework[];
  childCourses!: ChildCourse[];
  pickup!: Pickup[];

  ngOnInit() {
    this.dbService.children.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.children = value;
      this.cdr.detectChanges();
    });
    this.dbService.classes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.classes = value;
      this.cdr.detectChanges();
    });
    this.dbService.classSchedules.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.classSchedules = value;
    });
    this.dbService.courses.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.courses = value;
    });
    this.dbService.earlyCare.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.earlyCare = value;
    });
    this.dbService.lunch.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.lunch = value;
    });
    this.dbService.homework.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.homework = value;
    });
    this.dbService.childCourses.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.childCourses = value;
    });
    this.dbService.pickup.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.pickup = value;
    });
  }

  download(child: Child) {
    const classId = child.classId ? Number.parseInt(child.classId) : undefined;
    void this.excelService.exportActivities({
      child: child,
      childClass: classId ? this.classes.find((c) => c.id === classId) : undefined,
      classSchedules: classId ? this.classSchedules.filter((s) => s.classId === classId) : [],
      courses: this.courses,
      earlyCare: this.earlyCare.filter((item) => item.childId === child.id),
      lunch: this.lunch.filter((item) => item.childId === child.id),
      homework: this.homework.filter((item) => item.childId === child.id),
      childCourses: this.childCourses.filter((item) => item.childId === child.id),
      pickup: this.pickup.filter((item) => item.childId === child.id),
    });
  }
}
