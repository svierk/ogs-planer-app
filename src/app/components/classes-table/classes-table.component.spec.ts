import { TestBed } from '@angular/core/testing';
import { DbService } from 'src/app/services/db.service';
import { ClassesTableComponent } from './classes-table.component';

describe('ClassesTableComponent', () => {
  it('should show the classes with their actions', () => {
    // given
    const item = { id: 1, name: '1a', teacher: 'A' };
    TestBed.inject(DbService).classes.next([item]);

    // when
    const fixture = TestBed.createComponent(ClassesTableComponent);
    fixture.detectChanges();

    // then
    const element = fixture.nativeElement as HTMLElement;
    const { id, ...values } = item;

    expect(id).toBe(1);
    expect([...element.querySelectorAll('th')].map((e) => e.textContent?.trim())).toEqual([
      'Bezeichnung',
      'Lehrkraft',
      'Aktionen',
    ]);

    expect([...element.querySelectorAll('td')].slice(0, -1).map((e) => e.textContent?.trim())).toEqual(
      Object.values(values)
    );

    expect(element.querySelectorAll('td button').length).toBe(2);
  });
});
