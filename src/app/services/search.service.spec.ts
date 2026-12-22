import { TestBed } from '@angular/core/testing';
import { MatSort, SortDirection } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { SearchService } from './search.service';

const items: any[] = [{ test: 'test' }, { test: 'test' }];

describe('SearchService', () => {
  let service: SearchService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SearchService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should allow searching', () => {
    // given
    spyOn(service, 'search').and.callThrough();

    // when
    service.search({ target: {} } as Event, new MatTableDataSource(items));

    // then
    expect(service.search).toHaveBeenCalledTimes(1);
  });

  it('should allow sorting', () => {
    // given
    spyOn(service, 'sort').and.callThrough();

    // when
    service.sort({ active: 'default', direction: '' }, new MatTableDataSource(items));

    // then
    expect(service.sort).toHaveBeenCalledTimes(1);
  });

  describe('order', () => {
    const names = (source: MatTableDataSource<any>) =>
      source.sortData(source.data, source.sort!).map((item) => item.name as string);

    const sorted = (values: (string | null)[], direction: SortDirection) => {
      const sort = new MatSort();
      sort.active = 'name';
      sort.direction = direction;
      const source = service.sort(sort, new MatTableDataSource<any>(values.map((name) => ({ name }))));

      // the tables attach their MatSort, which makes the data source sort again
      source.sort = sort;

      expect(source.data.map((item) => item.name as string)).toEqual(names(source));
      return names(source);
    };

    it('should sort umlauts and lower case names alphabetically', () => {
      expect(sorted(['Zoe', 'Ärne', 'anna', 'Berta'], 'asc')).toEqual(['anna', 'Ärne', 'Berta', 'Zoe']);
      expect(sorted(['Berta', 'Ärne', 'Zoe', 'anna'], 'desc')).toEqual(['Zoe', 'Berta', 'Ärne', 'anna']);
    });

    it('should sort numbers in names by value', () => {
      expect(sorted(['10a', '2b', '2a'], 'asc')).toEqual(['2a', '2b', '10a']);
    });

    it('should sort missing values first', () => {
      expect(sorted(['b', null, 'a'], 'asc')).toEqual([null, 'a', 'b'] as string[]);
    });
  });
});
