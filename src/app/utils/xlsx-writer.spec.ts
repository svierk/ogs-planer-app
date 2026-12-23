import { strFromU8, unzipSync } from 'fflate';
import { Sheet, columnName, writeWorkbook } from './xlsx-writer';

describe('writeWorkbook', () => {
  const write = (sheet: Partial<Sheet>) => {
    const files = unzipSync(writeWorkbook({ name: 'Liste', columnWidths: [15, 15], rows: [], ...sheet }));
    return Object.fromEntries(
      Object.entries(files).map(([path, content]) => [
        path,
        new DOMParser().parseFromString(strFromU8(content), 'application/xml'),
      ])
    );
  };
  const writeSheet = (sheet: Partial<Sheet>) => write(sheet)['xl/worksheets/sheet1.xml'];

  it('should contain every part that is referenced', () => {
    // when
    const files = write({ rows: [{ values: ['a'] }] });

    // then
    const parts = [...files['[Content_Types].xml'].querySelectorAll('Override')].map((part) =>
      part.getAttribute('PartName')!.slice(1)
    );
    const targets = [...files['xl/_rels/workbook.xml.rels'].querySelectorAll('Relationship')].map(
      (relationship) => `xl/${relationship.getAttribute('Target')}`
    );

    expect(Object.keys(files)).toEqual(expect.arrayContaining([...parts, ...targets]));
    expect(Object.values(files).filter((file) => file.querySelector('parsererror'))).toEqual([]);
    expect(files['xl/workbook.xml'].querySelector('sheet')?.getAttribute('name')).toBe('Liste');
  });

  it('should keep special characters, line breaks and outer spaces', () => {
    // given
    const text = ' Kunst & <Werken> "AG"\nRaum 1 ';

    // then
    expect(writeSheet({ rows: [{ values: [text] }] }).querySelector('t')?.textContent).toBe(text);
  });

  it('should remove characters that would damage the file', () => {
    expect(writeSheet({ rows: [{ values: ['a\u0000\u001Fb'] }] }).querySelector('t')?.textContent).toBe('ab');
  });

  it('should respect the limits of excel', () => {
    // when
    const sheet = writeSheet({ columnWidths: [40000], rows: [{ values: ['x'.repeat(40000)] }] });

    // then
    expect(sheet.querySelector('t')?.textContent).toHaveLength(32767);
    expect(sheet.querySelector('col')?.getAttribute('width')).toBe('255');
  });

  it('should write numbers as numbers and leave out missing values', () => {
    // when
    const cells = [...writeSheet({ rows: [{ values: [7, null, undefined, '', '0151'] }] }).querySelectorAll('c')];

    // then
    expect(cells.map((cell) => [cell.getAttribute('r'), cell.getAttribute('t'), cell.textContent])).toEqual([
      ['A1', null, '7'],
      ['D1', 'inlineStr', ''],
      ['E1', 'inlineStr', '0151'],
    ]);
  });

  it('should not merge a single column', () => {
    // given
    const rows = [{ values: ['a'], merged: true }];

    // then
    expect(writeSheet({ rows }).querySelector('mergeCell')?.getAttribute('ref')).toBe('A1:B1');
    expect(writeSheet({ rows, columnWidths: [15] }).querySelector('mergeCells')).toBeNull();
  });
});

describe('columnName', () => {
  it('should continue after the last letter', () => {
    expect([1, 26, 27, 52, 703].map(columnName)).toEqual(['A', 'Z', 'AA', 'AZ', 'AAA']);
  });
});
