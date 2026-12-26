/**
 * Shows an Excel file of the app as a web page, for the screenshots of the documentation. It reads
 * the real file, but only knows what src/app/utils/xlsx-writer.ts writes.
 */
import { strFromU8, unzipSync } from 'fflate';

// Pixels per character. Excel uses 6 with Calibri; the fonts that replace it here are wider.
const CHARACTER_WIDTH = 7.6;

/** The page with the sheet. The element to take a picture of is `.sheet`. */
export function renderSpreadsheet(file) {
  const parts = unzipSync(new Uint8Array(file));
  const sheet = strFromU8(parts['xl/worksheets/sheet1.xml']);
  const styles = strFromU8(parts['xl/styles.xml']);

  const list = (xml, tag, item) => [
    ...xml.match(new RegExp(`<${tag} .*?</${tag}>`, 's'))[0].matchAll(new RegExp(`<${item}[ >].*?</${item}>`, 'gs')),
  ];
  const fonts = list(styles, 'fonts', 'font').map(([font]) => ({
    size: Number(font.match(/sz val="(\d+)"/)[1]),
    bold: font.includes('<b/>'),
  }));
  const fills = list(styles, 'fills', 'fill').map(([fill]) => fill.match(/fgColor rgb="FF(\w{6})"/)?.[1]);
  const formats = list(styles, 'cellXfs', 'xf').map(([format]) => {
    const { size, bold } = fonts[format.match(/fontId="(\d+)"/)[1]];
    const fill = fills[format.match(/fillId="(\d+)"/)[1]];
    return [
      `font-size: ${size}pt`,
      bold && 'font-weight: 700',
      fill && `background: #${fill}`,
      format.includes('horizontal="center"') && 'text-align: center',
    ]
      .filter(Boolean)
      .join('; ');
  });

  const widths = [...sheet.matchAll(/<col [^>]*width="([\d.]+)"/g)].map(([, width]) => width * CHARACTER_WIDTH);
  const letters = widths.map((_, index) => String.fromCodePoint(65 + index));
  const tableWidth = widths.reduce((sum, width) => sum + width, 36);
  const rows = [...sheet.matchAll(/<row r="(\d+)"(?: ht="(\d+)")?[^>]*>(.*?)<\/row>/gs)].map(
    ([, number, height, content]) => {
      const cells = new Map(
        [...content.matchAll(/<c r="([A-Z]+)\d+" s="(\d+)"[^>]*>(.*?)<\/c>/gs)].map(([, column, format, cell]) => [
          column,
          { format, text: cell.replace(/<[^<>]+>/g, '') },
        ])
      );
      const merged = sheet.includes(`<mergeCell ref="A${number}:`);
      const columns = merged ? ['A'] : letters;
      const span = merged ? widths.length : 1;
      const html = columns.map((column) => {
        const { format = 0, text = '' } = cells.get(column) ?? {};
        return `<td style="${formats[format]}" colspan="${span}">${text}</td>`;
      });
      return `<tr style="height: ${height ?? 16}pt"><th>${number}</th>${html.join('')}</tr>`;
    }
  );

  return `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; background: #fff; }
    .sheet { display: inline-block; font-family: Calibri, Carlito, Arial, sans-serif; color: #000; }
    table { border-collapse: collapse; table-layout: fixed; width: ${tableWidth}px; }
    td, th { box-sizing: border-box; padding: 0 4px; border: 1px solid #d4d4d4; overflow: hidden; white-space: nowrap; }
    th { background: #f3f3f3; color: #555; font-size: 10pt; font-weight: 400; text-align: center; }
  </style>
  <div class="sheet"><table>
    <colgroup><col style="width: 36px">${widths.map((width) => `<col style="width: ${width}px">`).join('')}</colgroup>
    <tr style="height: 16pt"><th></th>${letters.map((letter) => `<th>${letter}</th>`).join('')}</tr>
    ${rows.join('\n')}
  </table></div>`;
}
