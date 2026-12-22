import { Injectable } from '@angular/core';
import { Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';

type SortableItem = Record<string, string | number | null | undefined>;

@Injectable({
  providedIn: 'root',
})
export class SearchService {
  // German order: "Ä" next to "A", upper and lower case together, "2a" before "10a".
  private readonly collator = new Intl.Collator('de', { numeric: true });

  search(event: Event, source: MatTableDataSource<any>): MatTableDataSource<any> {
    const filterValue = (event.target as HTMLInputElement).value;
    source.filter = filterValue?.trim().toLowerCase();

    return source;
  }

  sort(sort: Sort, source: MatTableDataSource<any>): MatTableDataSource<any> {
    // With a MatSort attached the data source sorts once more on its own, by
    // plain character code. Replace that as well, otherwise it wins.
    source.sortData = (data: SortableItem[], { active, direction }) => this.sortItems(data, { active, direction });
    source.data = this.sortItems(source.data as SortableItem[], sort);

    return source;
  }

  private sortItems(items: SortableItem[], { active, direction }: Sort): SortableItem[] {
    if (!active || direction === '') return items;

    const factor = direction === 'asc' ? 1 : -1;
    return items.toSorted((a, b) => factor * this.collator.compare(`${a[active] ?? ''}`, `${b[active] ?? ''}`));
  }
}
