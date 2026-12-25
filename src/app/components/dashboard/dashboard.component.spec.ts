import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { of } from 'rxjs';
import { ActivityTypes } from 'src/app/models/activity-types';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let dialogSpy: Mock;
  const dialogRefSpyObj = {
    afterClosed: vi.fn().mockReturnValue(of({})),
    close: vi.fn().mockReturnValue(null),
  } as unknown as MatDialogRef<unknown>;
  dialogRefSpyObj.componentInstance = { body: '' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatDialogModule, MatIconModule, MatListModule, DashboardComponent],
    });
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    dialogSpy = vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue(dialogRefSpyObj);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open dialog', () => {
    // when
    component.openDialog(ActivityTypes.EarlyCare);
    fixture.detectChanges();

    // then
    expect(dialogSpy).toHaveBeenCalledTimes(1);
  });

  it('should open the update dialog', () => {
    // when
    component.openUpdateDialog();

    // then
    expect(dialogSpy).toHaveBeenCalledTimes(1);
  });

  describe('database backup', () => {
    it('should confirm a successful export', async () => {
      // given
      vi.spyOn(component.dbService, 'exportDatabase').mockResolvedValue('/tmp/backup.db');
      const toastSpy = vi.spyOn(component.toastService, 'showSuccessToast').mockReturnValue(undefined);

      // when
      await component.exportDatabase();

      // then
      expect(toastSpy).toHaveBeenCalledTimes(1);
    });

    it('should stay silent when the export was cancelled', async () => {
      // given
      vi.spyOn(component.dbService, 'exportDatabase').mockResolvedValue('');
      const toastSpy = vi.spyOn(component.toastService, 'showSuccessToast').mockReturnValue(undefined);

      // when
      await component.exportDatabase();

      // then
      expect(toastSpy).not.toHaveBeenCalled();
    });

    it('should report an invalid import file', async () => {
      // given
      vi.spyOn(component.dbService, 'importDatabase').mockResolvedValue('invalid');
      const toastSpy = vi.spyOn(component.toastService, 'showErrorToast').mockReturnValue(undefined);

      // when
      await component.importDatabase();

      // then
      expect(toastSpy).toHaveBeenCalledTimes(1);
    });

    it('should stay silent when the import was cancelled', async () => {
      // given
      vi.spyOn(component.dbService, 'importDatabase').mockResolvedValue('');
      const toastSpy = vi.spyOn(component.toastService, 'showErrorToast').mockReturnValue(undefined);

      // when
      await component.importDatabase();

      // then
      expect(toastSpy).not.toHaveBeenCalled();
    });

    it('should report an export that failed', async () => {
      // given
      vi.spyOn(component.dbService, 'exportDatabase').mockRejectedValue(new Error('disk full'));
      const toastSpy = vi.spyOn(component.toastService, 'showErrorToast').mockReturnValue(undefined);

      // when
      await component.exportDatabase();

      // then
      expect(toastSpy).toHaveBeenCalledTimes(1);
    });

    it('should report an import that failed', async () => {
      // given
      vi.spyOn(component.dbService, 'importDatabase').mockRejectedValue(new Error('file is gone'));
      const toastSpy = vi.spyOn(component.toastService, 'showErrorToast').mockReturnValue(undefined);

      // when
      await component.importDatabase();

      // then
      expect(toastSpy).toHaveBeenCalledTimes(1);
    });
  });
});
