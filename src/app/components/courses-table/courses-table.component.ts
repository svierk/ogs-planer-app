import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Course } from 'src/app/models/course';
import { DbService } from 'src/app/services/db.service';
import { CoursesCreateUpdateActionComponent } from '../courses-create-update-action/courses-create-update-action.component';
import { DataTableComponent, TableColumn } from '../data-table/data-table.component';
import { DeleteActionComponent } from '../delete-action/delete-action.component';

@Component({
  selector: 'ogs-courses-table',
  templateUrl: './courses-table.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DataTableComponent, CoursesCreateUpdateActionComponent, DeleteActionComponent],
})
export class CoursesTableComponent implements OnInit {
  readonly dbService = inject(DbService);
  readonly cdr = inject(ChangeDetectorRef);
  readonly destroyRef = inject(DestroyRef);
  readonly columns: TableColumn<Course>[] = [
    { key: 'name', label: 'Name' },
    { key: 'teacher', label: 'Kursleitung' },
    { key: 'day', label: 'Tag' },
    { key: 'start', label: 'Beginn' },
    { key: 'end', label: 'Ende' },
    { key: 'note', label: 'Notiz' },
  ];
  courses: Course[] = [];

  ngOnInit() {
    this.dbService.courses.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.courses = value;
      this.cdr.detectChanges();
    });
  }
}
