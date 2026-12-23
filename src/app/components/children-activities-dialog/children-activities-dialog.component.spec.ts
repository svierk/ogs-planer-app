import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { Child } from 'src/app/models/child';
import { Course } from 'src/app/models/course';
import { Days } from 'src/app/models/days';
import { DbService } from 'src/app/services/db.service';
import { ChildrenActivitiesDialogComponent } from './children-activities-dialog.component';

const child: Child = { id: 123, firstName: 'test', lastName: 'child', classId: '123' };
const courses: Course[] = [
  {
    id: 123,
    name: 'course',
    teacher: 'teacher',
    day: Days.Monday,
    start: 'start',
    end: 'end',
  },
];
const earlyCare: any[] = [{ id: 123, childId: 123 }];
const lunch: any[] = [{ id: 123, childId: 123 }];
const homework: any[] = [{ id: 123, childId: 123 }];
const childCourses: any[] = [{ id: 123, childId: 123, courseId: 123 }];
const pickup: any[] = [{ id: 123, childId: 123 }];

describe('ChildrenActivitiesDialogComponent', () => {
  let component: ChildrenActivitiesDialogComponent;
  let fixture: ComponentFixture<ChildrenActivitiesDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        BrowserAnimationsModule,
        MatCardModule,
        MatDialogModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        ChildrenActivitiesDialogComponent,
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
    fixture = TestBed.createComponent(ChildrenActivitiesDialogComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize children activities form as valid', () => {
    // given
    component.child = child;
    component.courses = courses;
    component.earlyCare = earlyCare;
    component.lunch = lunch;
    component.homework = homework;
    component.childCourses = childCourses;
    component.pickup = pickup;

    // when
    fixture.detectChanges();

    // then
    expect(component.activitiesForm.valid).toEqual(true);
  });

  it('should create children activities', () => {
    // given
    vi.spyOn(component.dbService, 'createEarlyCare').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'createLunch').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'createHomework').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'createPickup').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'createChildCourses').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getEarlyCare').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getLunch').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getHomework').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getChildCourses').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getPickup').mockReturnValue(undefined);
    component.child = child;
    component.courses = courses;
    component.childCourses = childCourses;

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component).toBeTruthy();
  });

  it('should update children activities', () => {
    // given
    vi.spyOn(component.dbService, 'updateEarlyCare').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'updateLunch').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'updateHomework').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'updatePickup').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'updateChildCourses').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getEarlyCare').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getLunch').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getHomework').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getChildCourses').mockReturnValue(undefined);
    vi.spyOn(component.dbService, 'getPickup').mockReturnValue(undefined);
    component.child = child;
    component.courses = courses;
    component.earlyCare = earlyCare;
    component.lunch = lunch;
    component.homework = homework;
    component.childCourses = childCourses;
    component.pickup = pickup;

    // when
    fixture.detectChanges();
    const button = fixture.debugElement.nativeElement.querySelector('button[type="submit"]');
    button.click();
    fixture.detectChanges();

    // then
    expect(component).toBeTruthy();
  });

  it('should remove all courses of the child if none is selected', () => {
    // given
    for (const method of ['updateEarlyCare', 'updateLunch', 'updateHomework', 'updatePickup'] as const) {
      vi.spyOn(component.dbService, method).mockReturnValue(undefined);
    }
    for (const method of ['getEarlyCare', 'getLunch', 'getHomework', 'getChildCourses', 'getPickup'] as const) {
      vi.spyOn(component.dbService, method).mockReturnValue(undefined);
    }
    const updateChildCourses = vi.spyOn(component.dbService, 'updateChildCourses').mockReturnValue(undefined);
    component.child = child;
    component.courses = courses;
    component.earlyCare = earlyCare;
    component.childCourses = childCourses;
    fixture.detectChanges();

    // when
    component.activitiesForm.get('coursesGroup.courseSelect')?.setValue([]);
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    // then
    expect(updateChildCourses).toHaveBeenCalledExactlyOnceWith(child.id);
  });
});
