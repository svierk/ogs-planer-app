import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DataTableComponent, TableColumn } from './data-table.component';

interface Item {
  name: string;
  room?: string | null;
}

@Component({
  template: `
    <ogs-data-table [items]="items()" [columns]="columns" singular="Klasse" plural="Klassen">
      <button class="create">Neu</button>
      <ng-template #actions let-item>
        <button class="edit">{{ item.name }} bearbeiten</button>
      </ng-template>
    </ogs-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DataTableComponent],
})
class HostComponent {
  readonly items = signal<Item[]>([{ name: 'Zoe', room: '1' }, { name: 'Ärne', room: '2' }, { name: 'anna' }]);
  columns: TableColumn<Item>[] = [
    { key: 'name', label: 'Name' },
    { key: 'room', label: 'Raum', text: ({ room }) => (room ? `Raum ${room}` : '') },
  ];
}

describe('DataTableComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const texts = (selector: string) => [...element.querySelectorAll(selector)].map((e) => e.textContent?.trim());
  const names = () => texts('td.mat-column-name');
  const search = (value: string) => {
    const input = element.querySelector('input') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('keyup'));
    fixture.detectChanges();
  };

  it('should show the columns and the actions of every row', () => {
    // then
    expect(texts('th')).toEqual(['Name', 'Raum', 'Aktionen']);
    expect(texts('td.mat-column-room')).toEqual(['', 'Raum 2', 'Raum 1']);
    expect(texts('button.edit')).toEqual(['anna bearbeiten', 'Ärne bearbeiten', 'Zoe bearbeiten']);
    expect(texts('button.create')).toEqual(['Neu']);
  });

  it('should sort by the first column and reverse the order on a click', () => {
    // given
    expect(names()).toEqual(['anna', 'Ärne', 'Zoe']);

    // when
    element.querySelector<HTMLElement>('th.mat-column-name .mat-sort-header-container')?.click();
    fixture.detectChanges();

    // then
    expect(names()).toEqual(['Zoe', 'Ärne', 'anna']);
  });

  it('should only show the rows that match the search', () => {
    // when
    search('ZO');

    // then
    expect(names()).toEqual(['Zoe']);

    // when
    search('nobody');

    // then
    expect(names()).toEqual([]);
    expect(texts('.mat-cell')).toEqual(['Keine Ergebnisse gefunden.']);
  });

  it('should keep the search when the data changes', () => {
    // given
    search('zo');

    // when - as after saving a record
    fixture.componentInstance.items.set([{ name: 'Zora' }, { name: 'Bo' }]);
    fixture.detectChanges();

    // then
    expect(names()).toEqual(['Zora']);
  });
});
