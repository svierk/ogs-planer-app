import { CdkScrollable } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatCheckbox, MatCheckboxChange } from '@angular/material/checkbox';
import { MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';
import { ToastService } from 'src/app/services/toast.service';
import { UpdateService } from 'src/app/services/update.service';

@Component({
  selector: 'ogs-update-dialog',
  templateUrl: './update-dialog.component.html',
  styleUrls: ['./update-dialog.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatDialogActions, MatDialogClose, MatButton, MatCheckbox],
})
export class UpdateDialogComponent implements OnInit {
  readonly updateService = inject(UpdateService);
  readonly toastService = inject(ToastService);

  ngOnInit() {
    // Also when an update is known already: there may be an even newer one.
    void this.updateService.search();
  }

  async setAutomatic({ checked, source }: MatCheckboxChange) {
    try {
      await this.updateService.setAutomatic(checked);
    } catch {
      source.checked = !checked;
      this.toastService.showErrorToast('Speichern fehlgeschlagen', 'Die Einstellung konnte nicht gespeichert werden.');
    }
  }

  async openDownloadPage() {
    try {
      await this.updateService.openDownloadPage();
    } catch {
      this.toastService.showErrorToast(
        'Öffnen fehlgeschlagen',
        'Die Download-Seite konnte nicht geöffnet werden: github.com/svierk/ogs-planer-app/releases'
      );
    }
  }
}
