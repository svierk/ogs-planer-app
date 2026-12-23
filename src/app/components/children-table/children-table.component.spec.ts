import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DbService } from 'src/app/services/db.service';
import { ExcelService } from 'src/app/services/excel.service';
import { ChildrenTableComponent } from './children-table.component';

const DAY = 'Montag';

describe('ChildrenTableComponent', () => {
  let exportActivities: Mock;
  let fixture: ComponentFixture<ChildrenTableComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    exportActivities = vi.fn().mockName('exportActivities');
    TestBed.configureTestingModule({ providers: [{ provide: ExcelService, useValue: { exportActivities } }] });

    const dbService = TestBed.inject(DbService);
    dbService.children.next([
      { id: 1, firstName: 'Ada', lastName: 'Test', classId: 5 },
      { id: 2, firstName: 'Bo', lastName: 'Test', classId: null },
    ]);
    dbService.classes.next([{ id: 5, name: '1a' }]);
    dbService.classSchedules.next([
      { id: 1, classId: 5, day: DAY },
      { id: 2, classId: 6, day: DAY },
    ]);
    dbService.lunch.next([
      { id: 1, childId: 1, day: DAY, participation: 1 },
      { id: 2, childId: 2, day: DAY, participation: 1 },
    ]);
    dbService.earlyCare.next([
      { id: 1, childId: 1, day: DAY, participation: 1, start: '1. Stunde' },
      { id: 2, childId: 2, day: DAY, participation: 1, start: '1. Stunde' },
    ]);
    dbService.homework.next([
      { id: 1, childId: 1, day: DAY, participation: 1 },
      { id: 2, childId: 2, day: DAY, participation: 1 },
    ]);
    dbService.childCourses.next([
      { id: 1, childId: 1, courseId: 7 },
      { id: 2, childId: 2, courseId: 7 },
    ]);
    dbService.pickup.next([
      { id: 1, childId: 1, day: DAY, pickupType: 'Wird abgeholt' },
      { id: 2, childId: 2, day: DAY, pickupType: 'Wird abgeholt' },
    ]);

    fixture = TestBed.createComponent(ChildrenTableComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const download = (row: number) =>
    [...element.querySelectorAll('button')].filter((b) => b.textContent?.includes('download'))[row].click();

  it('should show the name of the class', () => {
    expect([...element.querySelectorAll('td.mat-column-classId')].map((e) => e.textContent?.trim())).toEqual([
      '1a',
      '',
    ]);
  });

  it('should download only the activities of the chosen child', () => {
    // when
    download(0);

    // then
    const data = exportActivities.mock.lastCall![0];
    const activities = ['earlyCare', 'lunch', 'homework', 'childCourses', 'pickup'];

    expect(data.child.firstName).toBe('Ada');
    expect(data.childClass.name).toBe('1a');
    expect(data.classSchedules.map(({ id }: { id: number }) => id)).toEqual([1]);

    for (const activity of activities) {
      expect(data[activity].map(({ id }: { id: number }) => id)).toEqual([1]);
    }
  });

  it('should download the activities of a child without a class', () => {
    // when
    download(1);

    // then
    const data = exportActivities.mock.lastCall![0];

    expect(data.child.firstName).toBe('Bo');
    expect(data.childClass).toBeUndefined();
    expect(data.classSchedules).toEqual([]);
  });
});
