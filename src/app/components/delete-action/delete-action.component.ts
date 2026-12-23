import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { DeleteDialogComponent, DeleteDialogData, DeleteType } from '../delete-dialog/delete-dialog.component';

@Component({
  selector: 'ogs-delete-action',
  templateUrl: './delete-action.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MatIconButton, MatIcon],
})
export class DeleteActionComponent {
  readonly type = input.required<DeleteType>();
  readonly id = input.required<number>();

  readonly dialog = inject(MatDialog);

  openDialog() {
    const data: DeleteDialogData = { type: this.type(), id: this.id() };
    this.dialog.open(DeleteDialogComponent, { autoFocus: false, data });
  }
}
