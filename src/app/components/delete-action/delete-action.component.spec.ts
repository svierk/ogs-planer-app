import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DeleteDialogComponent } from '../delete-dialog/delete-dialog.component';
import { DeleteActionComponent } from './delete-action.component';

describe('DeleteActionComponent', () => {
  it('should ask before deleting', () => {
    // given
    const open = vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({} as MatDialogRef<unknown>);
    const fixture = TestBed.createComponent(DeleteActionComponent);
    fixture.componentRef.setInput('type', 'class');
    fixture.componentRef.setInput('id', 7);
    fixture.detectChanges();

    // when
    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    // then
    expect(open).toHaveBeenCalledTimes(1);

    // then
    expect(open).toHaveBeenCalledWith(DeleteDialogComponent, { autoFocus: false, data: { type: 'class', id: 7 } });
  });
});
