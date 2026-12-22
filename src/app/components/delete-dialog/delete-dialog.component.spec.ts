import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DbService } from 'src/app/services/db.service';
import { ToastService } from 'src/app/services/toast.service';
import { DeleteDialogComponent, DeleteType } from './delete-dialog.component';

describe('DeleteDialogComponent', () => {
  let calls: string[];

  const open = (type: DeleteType) => {
    calls = [];
    const record = (name: string) => (value?: number) => calls.push(value === undefined ? name : `${name} ${value}`);

    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close: record('close') } },
        { provide: MAT_DIALOG_DATA, useValue: { type, id: 7 } },
        {
          provide: DbService,
          useValue: {
            deleteChild: record('deleteChild'),
            getChildren: record('getChildren'),
            deleteClass: record('deleteClass'),
            getClasses: record('getClasses'),
            deleteCourse: record('deleteCourse'),
            getCourses: record('getCourses'),
          },
        },
        {
          provide: ToastService,
          useValue: { showSuccessToast: (_title: string, message: string) => calls.push(message) },
        },
      ],
    });
    const fixture = TestBed.createComponent(DeleteDialogComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  const expected: [DeleteType, string, string[]][] = [
    ['child', 'Schüler', ['deleteChild 7', 'getChildren', 'Schüler wurde entfernt.', 'close']],
    ['class', 'Klasse', ['deleteClass 7', 'getClasses', 'Klasse wurde entfernt.', 'close']],
    ['course', 'Kurs', ['deleteCourse 7', 'getCourses', 'Kurs wurde entfernt.', 'close']],
  ];

  for (const [type, label, deletion] of expected) {
    it(`should delete a ${type} after clicking on the delete button`, () => {
      // given
      const element = open(type);

      expect(element.querySelector('h1')?.textContent).toBe(`${label} löschen`);
      expect(calls).toEqual([]);

      // when
      element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();

      // then
      expect(calls).toEqual(deletion);
    });
  }

  it('should delete after pressing enter', () => {
    // given
    open('child');

    // when
    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    // then
    expect(calls).toEqual(expected[0][2]);
  });

  it('should not delete after pressing enter on the cancel button', () => {
    // given
    const element = open('child');
    document.body.appendChild(element);

    // when
    element
      .querySelector('button[mat-dialog-close]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    // then
    expect(calls).toEqual([]);
  });
});
