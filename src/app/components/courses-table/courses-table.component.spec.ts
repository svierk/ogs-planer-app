import { TestBed } from '@angular/core/testing';
import { DbService } from 'src/app/services/db.service';
import { CoursesTableComponent } from './courses-table.component';

describe('CoursesTableComponent', () => {
  it('should show the courses with their actions', () => {
    // given
    const item = { id: 1, name: 'Chor', teacher: 'B', day: 'Montag', start: '14:00', end: '15:00', note: 'Aula' };
    TestBed.inject(DbService).courses.next([item]);

    // when
    const fixture = TestBed.createComponent(CoursesTableComponent);
    fixture.detectChanges();

    // then
    const element = fixture.nativeElement as HTMLElement;
    const { id, ...values } = item;

    expect(id).toBe(1);
    expect([...element.querySelectorAll('th')].map((e) => e.textContent?.trim())).toEqual([
      'Name',
      'Kursleitung',
      'Tag',
      'Beginn',
      'Ende',
      'Notiz',
      'Aktionen',
    ]);

    expect([...element.querySelectorAll('td')].slice(0, -1).map((e) => e.textContent?.trim())).toEqual(
      Object.values(values)
    );

    expect(element.querySelectorAll('td button').length).toBe(2);
  });
});
