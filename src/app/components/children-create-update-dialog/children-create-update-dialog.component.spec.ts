import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { DbService } from 'src/app/services/db.service';
import { ChildrenCreateUpdateDialogComponent } from './children-create-update-dialog.component';

describe('ChildrenCreateUpdateDialogComponent', () => {
  let component: ChildrenCreateUpdateDialogComponent;
  let fixture: ComponentFixture<ChildrenCreateUpdateDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        BrowserAnimationsModule,
        MatDialogModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        ChildrenCreateUpdateDialogComponent,
      ],
      providers: [
        {
          provide: MatDialogRef,
          useFactory: () => ({
            close: vi.fn().mockName('MatDialogRef.close'),
            afterClosed: vi.fn().mockName('MatDialogRef.afterClosed'),
          }),
        },
        {
          provide: MAT_DIALOG_DATA,
          useValue: null,
        },
        DbService,
      ],
    });
    fixture = TestBed.createComponent(ChildrenCreateUpdateDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create child', () => {
    // given
    vi.spyOn(component.dbService, 'createChild').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getChildren').mockReturnValue(undefined);
    vi.spyOn(component, 'submit');
    component.firstName?.setValue('test');
    component.lastName?.setValue('child');

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component.submit).toHaveBeenCalledTimes(1);
  });

  it('should update child', () => {
    // given
    vi.spyOn(component.dbService, 'updateChild').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getChildren').mockReturnValue(undefined);
    vi.spyOn(component, 'submit');
    component.firstName?.setValue('test');
    component.lastName?.setValue('child');
    component.child = {
      firstName: 'test',
      lastName: 'child',
    };

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component.submit).toHaveBeenCalledTimes(1);
  });
});
