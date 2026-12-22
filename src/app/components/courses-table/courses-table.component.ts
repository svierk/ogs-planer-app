import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSort, Sort, MatSortHeader } from '@angular/material/sort';
import {
  MatTableDataSource,
  MatTable,
  MatColumnDef,
  MatHeaderCellDef,
  MatHeaderCell,
  MatCellDef,
  MatCell,
  MatHeaderRowDef,
  MatHeaderRow,
  MatRowDef,
  MatRow,
  MatNoDataRow,
} from '@angular/material/table';
import { Course } from 'src/app/models/course';
import { DbService } from 'src/app/services/db.service';
import { SearchService } from 'src/app/services/search.service';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';
import { CoursesCreateUpdateActionComponent } from '../courses-create-update-action/courses-create-update-action.component';
import { CoursesDeleteActionComponent } from '../courses-delete-action/courses-delete-action.component';

@Component({
  selector: 'ogs-courses-table',
  templateUrl: './courses-table.component.html',
  styleUrls: ['./courses-table.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatFormField,
    MatLabel,
    MatInput,
    MatIcon,
    MatSuffix,
    CoursesCreateUpdateActionComponent,
    MatTable,
    MatSort,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatSortHeader,
    MatCellDef,
    MatCell,
    CoursesDeleteActionComponent,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    MatNoDataRow,
  ],
})
export class CoursesTableComponent implements AfterViewInit, OnInit {
  @ViewChild(MatSort) sort!: MatSort;

  readonly dbService = inject(DbService);
  readonly searchService = inject(SearchService);
  readonly cdr = inject(ChangeDetectorRef);
  readonly destroyRef = inject(DestroyRef);
  courses: Course[] = [];
  displayedColumns: string[] = ['name', 'teacher', 'day', 'start', 'end', 'note', 'actions'];
  dataSource!: MatTableDataSource<Course>;

  ngOnInit() {
    this.dbService.courses.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.courses = value;
      this.dataSource = new MatTableDataSource(this.courses);
      this.sortData({ active: 'name', direction: 'asc' });
      this.cdr.detectChanges();
    });
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
  }

  search(event: Event) {
    this.dataSource = this.searchService.search(event, this.dataSource);
  }

  sortData(sort: Sort) {
    this.dataSource = this.searchService.sort(sort, this.dataSource);
    this.dataSource.sort = this.sort;
  }
}
