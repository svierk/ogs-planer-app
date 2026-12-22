import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { of } from 'rxjs';
import { ChildrenActivitiesActionComponent } from './children-activities-action.component';

describe('ChildrenActivitiesActionComponent', () => {
  let component: ChildrenActivitiesActionComponent;
  let fixture: ComponentFixture<ChildrenActivitiesActionComponent>;
  let dialogSpy: Mock;
  const dialogRefSpyObj = {
    afterClosed: vi.fn().mockReturnValue(of({})),
    close: vi.fn().mockReturnValue(null),
  } as unknown as MatDialogRef<unknown>;
  dialogRefSpyObj.componentInstance = { body: '' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatDialogModule, MatIconModule, ChildrenActivitiesActionComponent],
    });
    fixture = TestBed.createComponent(ChildrenActivitiesActionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    dialogSpy = vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue(dialogRefSpyObj);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open dialog', () => {
    // given
    fixture.componentRef.setInput('child', { id: 1, firstName: '', lastName: '' });

    // when
    component.openDialog();
    fixture.detectChanges();

    // then
    expect(dialogSpy).toHaveBeenCalledTimes(1);
  });
});
