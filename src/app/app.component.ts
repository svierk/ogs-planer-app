import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { DesktopBridge } from './models/desktop-bridge';
import { DbService } from './services/db.service';
import { ToastService } from './services/toast.service';
import { UpdateService } from './services/update.service';
import { ToasterComponent } from './components/toaster/toaster.component';
import { MatToolbar } from '@angular/material/toolbar';
import { MatAnchor, MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'ogs-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ToasterComponent,
    MatToolbar,
    MatAnchor,
    MatButton,
    MatIconButton,
    MatIcon,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
})
export class AppComponent implements OnInit {
  readonly dbService = inject(DbService);
  readonly updateService = inject(UpdateService);
  readonly toastService = inject(ToastService);
  readonly dialog = inject(MatDialog);

  bridge = (globalThis as { ogsPlaner?: DesktopBridge }).ogsPlaner;

  title = 'ogs-planer-app';

  ngOnInit() {
    this.dbService.getChildren();
    this.dbService.getClasses();
    this.dbService.getClassSchedules();
    this.dbService.getCourses();
    this.dbService.getEarlyCare();
    this.dbService.getLunch();
    this.dbService.getHomework();
    this.dbService.getChildCourses();
    this.dbService.getPickup();
    void this.updateService.start();
  }

  async openUpdateDialog() {
    // On demand, like the pages: most starts do not need it.
    const { UpdateDialogComponent } = await import('./components/update-dialog/update-dialog.component');
    this.dialog.open(UpdateDialogComponent, { autoFocus: false });
  }

  async openDocumentation() {
    try {
      await this.bridge?.openDocumentation();
    } catch {
      this.toastService.showErrorToast(
        'Öffnen fehlgeschlagen',
        'Die Dokumentation konnte nicht geöffnet werden: svierk.github.io/ogs-planer-app'
      );
    }
  }
}
