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

  it.each(['phone', 'mobile'])('should only accept 7 to 15 digits for %s', (field) => {
    // given
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>(`#child-${field}`)!;
    const errorFor = (length: number) => {
      input.value = '1'.repeat(length);
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      return element.querySelector('mat-error')?.textContent;
    };

    // then
    expect(errorFor(6)).toBe('Mind. 7 Ziffern erforderlich.');
    expect(errorFor(7)).toBeUndefined();
    expect(errorFor(15)).toBeUndefined();
    expect(errorFor(16)).toBe('Max. 15 Ziffern möglich.');
  });

  it('should save the child with the chosen class', () => {
    // given
    const createChild = vi.spyOn(component.dbService, 'createChild').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getChildren').mockReturnValue(undefined);
    component.dbService.classes.next([
      { id: 6, name: '2a' },
      { id: 5, name: '1a' },
    ]);
    component.firstName?.setValue('test');
    component.lastName?.setValue('child');
    fixture.detectChanges();

    // when
    fixture.nativeElement.querySelector('.mat-mdc-select-trigger').click();
    fixture.detectChanges();
    const options = [...document.querySelectorAll<HTMLElement>('mat-option')];
    options[0].click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    // then
    expect(options.map((option) => option.textContent?.trim())).toEqual(['1a', '2a']);
    expect(createChild.mock.lastCall![0]).toMatchObject({ firstName: 'test', lastName: 'child', classId: 5 });
  });

  it('should not save a child without a name', () => {
    // given
    const createChild = vi.spyOn(component.dbService, 'createChild').mockReturnValue(undefined);

    // when
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    // then
    expect(createChild).not.toHaveBeenCalled();
    expect(component.dialogRef.close).not.toHaveBeenCalled();
  });
});
