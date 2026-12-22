import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { of } from 'rxjs';
import { ChildrenCreateUpdateActionComponent } from './children-create-update-action.component';

describe('ChildrenCreateUpdateActionComponent', () => {
  let component: ChildrenCreateUpdateActionComponent;
  let fixture: ComponentFixture<ChildrenCreateUpdateActionComponent>;
  let dialogSpy: Mock;
  const dialogRefSpyObj = {
    afterClosed: vi.fn().mockReturnValue(of({})),
    close: vi.fn().mockReturnValue(null),
  } as unknown as MatDialogRef<unknown>;
  dialogRefSpyObj.componentInstance = { body: '' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatDialogModule, MatIconModule, ChildrenCreateUpdateActionComponent],
    });
    fixture = TestBed.createComponent(ChildrenCreateUpdateActionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    dialogSpy = vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue(dialogRefSpyObj);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open dialog', () => {
    // when
    component.openDialog();
    fixture.detectChanges();

    // then
    expect(dialogSpy).toHaveBeenCalledTimes(1);
  });
});
