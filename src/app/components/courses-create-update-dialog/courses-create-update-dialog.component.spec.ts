import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { Days } from 'src/app/models/days';
import { DbService } from 'src/app/services/db.service';
import { CoursesCreateUpdateDialogComponent } from './courses-create-update-dialog.component';

describe('CoursesCreateUpdateDialogComponent', () => {
  let component: CoursesCreateUpdateDialogComponent;
  let fixture: ComponentFixture<CoursesCreateUpdateDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        BrowserAnimationsModule,
        MatDialogModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        CoursesCreateUpdateDialogComponent,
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
    fixture = TestBed.createComponent(CoursesCreateUpdateDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create course', () => {
    // given
    vi.spyOn(component.dbService, 'createCourse').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getCourses').mockReturnValue(undefined);
    vi.spyOn(component, 'submit');
    component.name?.setValue('course');
    component.teacher?.setValue('teacher');
    component.start?.setValue('start');
    component.end?.setValue('end');

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component.submit).toHaveBeenCalledTimes(1);
  });

  it('should update course', () => {
    // given
    vi.spyOn(component.dbService, 'updateCourse').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getCourses').mockReturnValue(undefined);
    vi.spyOn(component, 'submit');
    component.name?.setValue('course');
    component.teacher?.setValue('teacher');
    component.start?.setValue('start');
    component.end?.setValue('end');
    component.course = {
      name: 'course',
      teacher: 'teacher',
      day: Days.Monday,
      start: 'start',
      end: 'end',
    };

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component.submit).toHaveBeenCalledTimes(1);
  });

  it('should not save a course without a name', () => {
    // given
    const createCourse = vi.spyOn(component.dbService, 'createCourse').mockReturnValue(undefined);

    // when
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    // then
    expect(createCourse).not.toHaveBeenCalled();
    expect(component.dialogRef.close).not.toHaveBeenCalled();
  });
});
