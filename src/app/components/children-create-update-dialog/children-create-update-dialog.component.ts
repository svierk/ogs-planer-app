import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogConfig,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
  MatDialogClose,
} from '@angular/material/dialog';
import { Child } from 'src/app/models/child';
import { Class } from 'src/app/models/class';
import { DbService } from 'src/app/services/db.service';
import { ToastService } from 'src/app/services/toast.service';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatFormField, MatLabel, MatError } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatButton } from '@angular/material/button';

@Component({
  selector: 'ogs-children-create-update-dialog',
  templateUrl: './children-create-update-dialog.component.html',
  providers: [FormBuilder],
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
    MatInput,
    MatError,
    MatSelect,
    MatOption,
    MatDialogActions,
    MatButton,
    MatDialogClose,
  ],
})
export class ChildrenCreateUpdateDialogComponent implements OnInit {
  dbService = inject(DbService);
  dialogRef = inject<MatDialogRef<ChildrenCreateUpdateDialogComponent>>(MatDialogRef);
  readonly fb = inject(FormBuilder);
  readonly toastService = inject(ToastService);

  child!: Child;
  classes!: Class[];
  childForm!: FormGroup;

  constructor() {
    const data = inject<MatDialogConfig>(MAT_DIALOG_DATA);

    this.child = data as Child;
    this.dbService.classes.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.classes = value;
      this.classes.sort((a, b) => a.name.localeCompare(b.name));
    });
  }

  get firstName() {
    return this.childForm.get('firstName');
  }

  get lastName() {
    return this.childForm.get('lastName');
  }

  get phone() {
    return this.childForm.get('phone');
  }

  get mobile() {
    return this.childForm.get('mobile');
  }

  ngOnInit() {
    this.init();
  }

  closeDialog() {
    this.dialogRef.close();
  }

  submit() {
    if (this.childForm.valid) {
      const current = { ...this.childForm.getRawValue() };
      current.classId = current.classSelect;

      if (this.child) {
        current.id = this.child.id;
        this.updateChild(current as Child);
        return;
      }

      this.createChild(current as Child);
    }
  }

  private init() {
    this.childForm = this.fb.group({
      firstName: this.fb.control(this.child?.firstName ?? '', [Validators.required]),
      lastName: this.fb.control(this.child?.lastName ?? '', [Validators.required]),
      phone: this.fb.control(this.child?.phone ?? '', [Validators.minLength(7), Validators.maxLength(15)]),
      mobile: this.fb.control(this.child?.mobile ?? '', [Validators.minLength(7), Validators.maxLength(15)]),
      emergencyContact: this.fb.control(this.child?.emergencyContact ?? '', []),
      classSelect: this.fb.control(this.child?.classId ?? '', []),
      pickupAuthorization: this.fb.control(this.child?.pickupAuthorization ?? '', []),
      allergies: this.fb.control(this.child?.allergies ?? '', []),
    });
  }

  private createChild(child: Child) {
    this.dbService.createChild(child);
    this.toastService.showSuccessToast('Erstellen erfolgreich', 'Schüler wurde angelegt.');
    this.closeDialog();
    this.dbService.getChildren();
  }

  private updateChild(child: Child) {
    this.dbService.updateChild(child);
    this.toastService.showSuccessToast('Update erfolgreich', 'Schüler wurde aktualisiert.');
    this.closeDialog();
    this.dbService.getChildren();
  }
}
