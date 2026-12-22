import { Component, HostListener, inject, ChangeDetectionStrategy } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogConfig,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
  MatDialogClose,
} from '@angular/material/dialog';
import { DbService } from 'src/app/services/db.service';
import { ToastService } from 'src/app/services/toast.service';
import { isConfirmKeyPress } from 'src/app/utils/confirm-key';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatButton } from '@angular/material/button';

@Component({
  selector: 'ogs-courses-delete-dialog',
  templateUrl: './courses-delete-dialog.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatDialogActions, MatButton, MatDialogClose],
})
export class CoursesDeleteDialogComponent {
  readonly dbService = inject(DbService);
  readonly toastService = inject(ToastService);
  dialogRef = inject<MatDialogRef<CoursesDeleteDialogComponent>>(MatDialogRef);

  courseId!: number;

  constructor() {
    const data = inject<MatDialogConfig>(MAT_DIALOG_DATA);

    this.courseId = +data;
  }

  @HostListener('window:keydown.Enter', ['$event'])
  handleKeyDown(event: Event) {
    if (!isConfirmKeyPress(event)) return;

    event.preventDefault();
    this.deleteCourse();
    this.closeDialog();
  }

  closeDialog() {
    this.dialogRef.close();
  }

  deleteCourse() {
    this.dbService.deleteCourse(this.courseId);
    this.dbService.getCourses();
    this.toastService.showSuccessToast('Löschen erfolgreich', 'Kurs wurde entfernt.');
    this.closeDialog();
  }
}
