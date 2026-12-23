import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Class } from 'src/app/models/class';
import { DbService } from 'src/app/services/db.service';
import { ClassesCreateUpdateActionComponent } from '../classes-create-update-action/classes-create-update-action.component';
import { DataTableComponent, TableColumn } from '../data-table/data-table.component';
import { DeleteActionComponent } from '../delete-action/delete-action.component';

@Component({
  selector: 'ogs-classes-table',
  templateUrl: './classes-table.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DataTableComponent, ClassesCreateUpdateActionComponent, DeleteActionComponent],
})
export class ClassesTableComponent implements OnInit {
  readonly dbService = inject(DbService);
  readonly cdr = inject(ChangeDetectorRef);
  readonly destroyRef = inject(DestroyRef);
  readonly columns: TableColumn<Class>[] = [
    { key: 'name', label: 'Bezeichnung' },
    { key: 'teacher', label: 'Lehrkraft' },
  ];
  classes: Class[] = [];

  ngOnInit() {
    this.dbService.classes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.classes = value;
      this.cdr.detectChanges();
    });
  }
}
