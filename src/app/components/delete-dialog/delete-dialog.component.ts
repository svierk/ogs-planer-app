import { CdkScrollable } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { DbService } from 'src/app/services/db.service';
import { ToastService } from 'src/app/services/toast.service';
import { isConfirmKeyPress } from 'src/app/utils/confirm-key';

export type DeleteType = 'child' | 'class' | 'course';

export interface DeleteDialogData {
  type: DeleteType;
  id: number;
}

const LABELS: Record<DeleteType, string> = { child: 'Schüler', class: 'Klasse', course: 'Kurs' };

@Component({
  selector: 'ogs-delete-dialog',
  templateUrl: './delete-dialog.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatDialogActions, MatButton, MatDialogClose],
})
export class DeleteDialogComponent {
  readonly dbService = inject(DbService);
  readonly toastService = inject(ToastService);
  readonly dialogRef = inject<MatDialogRef<DeleteDialogComponent>>(MatDialogRef);
  readonly data = inject<DeleteDialogData>(MAT_DIALOG_DATA);
  readonly label = LABELS[this.data.type];

  @HostListener('window:keydown.Enter', ['$event'])
  handleKeyDown(event: Event) {
    if (!isConfirmKeyPress(event)) return;

    event.preventDefault();
    this.delete();
  }

  closeDialog() {
    this.dialogRef.close();
  }

  delete() {
    const { type, id } = this.data;

    switch (type) {
      case 'child':
        this.dbService.deleteChild(id);
        this.dbService.getChildren();
        break;
      case 'class':
        this.dbService.deleteClass(id);
        this.dbService.getClasses();
        break;
      case 'course':
        this.dbService.deleteCourse(id);
        this.dbService.getCourses();
        break;
    }

    this.toastService.showSuccessToast('Löschen erfolgreich', `${this.label} wurde entfernt.`);
    this.closeDialog();
  }
}
