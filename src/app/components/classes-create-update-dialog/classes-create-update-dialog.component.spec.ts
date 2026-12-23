import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HomeworkTimes } from 'src/app/models/homework-times';
import { LunchTimes } from 'src/app/models/lunch-times';
import { DbService } from 'src/app/services/db.service';
import { ClassesCreateUpdateDialogComponent } from './classes-create-update-dialog.component';

describe('ClassesCreateUpdateDialogComponent', () => {
  let component: ClassesCreateUpdateDialogComponent;
  let fixture: ComponentFixture<ClassesCreateUpdateDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        BrowserAnimationsModule,
        MatCardModule,
        MatDialogModule,
        MatIconModule,
        MatInputModule,
        MatListModule,
        MatSelectModule,
        ReactiveFormsModule,
        ClassesCreateUpdateDialogComponent,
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
    fixture = TestBed.createComponent(ClassesCreateUpdateDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create class', () => {
    // given
    vi.spyOn(component.dbService, 'createClass').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getClasses').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getClassSchedules').mockReturnValue(undefined);
    vi.spyOn(component, 'submit');
    component.name?.setValue('1a');
    component.teacher?.setValue('teacher');

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component.submit).toHaveBeenCalledTimes(1);
  });

  it('should update class', () => {
    // given
    vi.spyOn(component.dbService, 'updateClass').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getClasses').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getClassSchedules').mockReturnValue(undefined);
    vi.spyOn(component, 'submit');
    component.name?.setValue('1a');
    component.classItem = {
      name: '1a',
    };

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component.submit).toHaveBeenCalledTimes(1);
  });

  it('should allow lunch slot change', () => {
    // when
    component.onChange({
      value: LunchTimes.first,
      source: {
        ngControl: {
          name: 'lunchMonday',
        },
      },
    } as MatSelectChange);
    fixture.detectChanges();

    // then
    expect(component.classForm.get('lunchMonday')?.value).toEqual(LunchTimes.first);
  });

  it('should allow homework slot change', () => {
    // when
    component.onChange({
      value: HomeworkTimes.first,
      source: {
        ngControl: {
          name: 'homeworkMonday',
        },
      },
    } as MatSelectChange);
    fixture.detectChanges();

    // then
    expect(component.classForm.get('homeworkMonday')?.value).toEqual(HomeworkTimes.first);
  });

  it('should not save a class without a name', () => {
    // given
    const createClass = vi.spyOn(component.dbService, 'createClass').mockReturnValue(undefined);

    // when
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    // then
    expect(createClass).not.toHaveBeenCalled();
    expect(component.dialogRef.close).not.toHaveBeenCalled();
  });

  it('should preselect the saved times of the class', () => {
    // given
    component.classItem = { id: 5, name: '1a' };
    component.classSchedules = [
      { classId: 6, day: 'Montag', lunchTime: LunchTimes.third, homeworkTime: HomeworkTimes.third },
      { classId: 5, day: 'Montag', lunchTime: LunchTimes.second, homeworkTime: HomeworkTimes.second },
    ];

    // when
    component.ngOnInit();

    // then
    expect(component.classForm.value).toMatchObject({
      lunchMonday: LunchTimes.second,
      homeworkMonday: HomeworkTimes.second,
      lunchTuesday: LunchTimes.first,
      homeworkTuesday: HomeworkTimes.first,
    });
  });
});
