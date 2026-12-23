import { NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  OnChanges,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatSort, Sort, MatSortHeader } from '@angular/material/sort';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatNoDataRow,
  MatRow,
  MatRowDef,
  MatTable,
  MatTableDataSource,
} from '@angular/material/table';
import { SearchService } from 'src/app/services/search.service';

export interface TableColumn<T> {
  key: keyof T & string;
  label: string;
  /** Text to show if it is not the stored value. Such a column cannot be sorted. */
  text?: (item: T) => string | undefined;
}

/**
 * Table with search and sorting. The content is placed next to the search field,
 * and `<ng-template #actions let-item>` in the last column of every row.
 */
@Component({
  selector: 'ogs-data-table',
  templateUrl: './data-table.component.html',
  styleUrls: ['./data-table.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NgTemplateOutlet,
    MatFormField,
    MatLabel,
    MatInput,
    MatIcon,
    MatSuffix,
    MatTable,
    MatSort,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatSortHeader,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    MatNoDataRow,
  ],
})
export class DataTableComponent<T> implements OnChanges, AfterViewInit {
  readonly items = input.required<T[]>();
  readonly columns = input.required<TableColumn<T>[]>();
  /** What the table contains, in the singular for the search and in the plural for the table. */
  readonly singular = input.required<string>();
  readonly plural = input.required<string>();

  readonly actions = contentChild.required<TemplateRef<{ $implicit: T }>>('actions');
  readonly sort = viewChild.required(MatSort);

  readonly searchService = inject(SearchService);
  readonly displayedColumns = computed(() => [...this.columns().map(({ key }) => key), 'actions']);
  readonly dataSource = new MatTableDataSource<T>();

  ngOnChanges() {
    this.dataSource.data = this.items();
    this.sortData({ active: this.columns()[0].key, direction: 'asc' });
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort();
  }

  search(event: Event) {
    this.searchService.search(event, this.dataSource);
  }

  sortData(sort: Sort) {
    this.searchService.sort(sort, this.dataSource);
  }
}
