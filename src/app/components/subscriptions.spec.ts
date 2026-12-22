import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Subject } from 'rxjs';
import { ActivityTypes } from '../models/activity-types';
import { DbService } from '../services/db.service';
import { ToastService } from '../services/toast.service';
import { ChildrenActivitiesDialogComponent } from './children-activities-dialog/children-activities-dialog.component';
import { ChildrenCreateUpdateDialogComponent } from './children-create-update-dialog/children-create-update-dialog.component';
import { ChildrenTableComponent } from './children-table/children-table.component';
import { ClassesCreateUpdateDialogComponent } from './classes-create-update-dialog/classes-create-update-dialog.component';
import { ClassesTableComponent } from './classes-table/classes-table.component';
import { CoursesTableComponent } from './courses-table/courses-table.component';
import { DashboardListDialogComponent } from './dashboard-list-dialog/dashboard-list-dialog.component';
import { ToasterComponent } from './toaster/toaster.component';

const child = { id: 1, firstName: 'test', lastName: 'child' };

// The services live as long as the app. A component that stays subscribed after it
// was destroyed is never released, and its handlers run again on every change.
describe('Subscriptions to the services', () => {
  const observed = () =>
    [TestBed.inject(DbService), TestBed.inject(ToastService)].flatMap((service) =>
      Object.entries(service)
        .filter(([, value]) => value instanceof Subject && value.observed)
        .map(([name]) => name)
    );

  const components: [Type<unknown>, unknown?][] = [
    [ChildrenTableComponent],
    [ClassesTableComponent],
    [CoursesTableComponent],
    [ToasterComponent],
    [ChildrenActivitiesDialogComponent, child],
    [ChildrenCreateUpdateDialogComponent, child],
    [ClassesCreateUpdateDialogComponent, { id: 1, name: '1a' }],
    [DashboardListDialogComponent, ActivityTypes.Lunch],
  ];

  for (const [component, data] of components) {
    it(`should end when ${component.name} is destroyed`, () => {
      // given
      TestBed.configureTestingModule({
        providers: [
          provideNoopAnimations(),
          { provide: MAT_DIALOG_DATA, useValue: data },
          { provide: MatDialogRef, useValue: {} },
        ],
      });
      const fixture = TestBed.createComponent(component);
      fixture.detectChanges();

      expect(observed()).not.toEqual([]);

      // when
      fixture.destroy();

      // then
      expect(observed()).toEqual([]);
    });
  }
});
