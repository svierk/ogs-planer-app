import { strToU8, zipSync } from 'fflate';

// Writes Excel workbooks with a single sheet. Covers only what the exported
// lists need; everything that is not set keeps the default of Excel, such as
// the grid lines, the page setup and the row heights.

export interface CellStyle {
  bold?: boolean;
  /** Font size in points. */
  size?: number;
  /** Background as hex color without "#", e.g. "7AC9FF". */
  fill?: string;
  /** Centers the text horizontally and vertically. */
  centered?: boolean;
}

/** Null and undefined leave the cell out. */
export type CellValue = string | number | null | undefined;

export interface Row {
  values: CellValue[];
  /** Applies to all cells of the row. */
  style?: CellStyle;
  /** Height in points. */
  height?: number;
  /** Merges the first cell across all columns. */
  merged?: boolean;
}

export interface Sheet {
  name: string;
  /** Widths in characters. */
  columnWidths: number[];
  rows: Row[];
}

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

// Limits of Excel, which reports a damaged file if they are exceeded
const MAX_COLUMN_WIDTH = 255;
const MAX_TEXT_LENGTH = 32767;

// The width of a column includes a padding of 5 pixels next to the characters,
// which are 6 pixels wide. Excel stores it in steps of 1/256.
const COLUMN_PADDING = Math.round((5 / 6) * 256) / 256;

// Control characters are not allowed in XML, not even escaped
// eslint-disable-next-line no-control-regex
const INVALID_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

function escapeXml(text: string): string {
  return text
    .replaceAll(INVALID_CHARACTERS, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** The letters of a 1-based column, e.g. "AA" for 27. */
export function columnName(column: number): string {
  let name = '';
  for (let n = column; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCodePoint(65 + ((n - 1) % 26)) + name;
  }
  return name;
}

function cellXml(ref: string, value: string | number, format: number): string {
  if (typeof value === 'number') return `<c r="${ref}" s="${format}"><v>${value}</v></c>`;
  const text = escapeXml(value.slice(0, MAX_TEXT_LENGTH));
  return `<c r="${ref}" s="${format}" t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
}

function rowXml({ values, height }: Row, rowNumber: number, format: number): string {
  const cells = values.map((value, i) =>
    value === null || value === undefined ? '' : cellXml(`${columnName(i + 1)}${rowNumber}`, value, format)
  );
  const heightXml = height ? ` ht="${height}" customHeight="1"` : '';
  return `<row r="${rowNumber}"${heightXml}>${cells.join('')}</row>`;
}

function sheetXml({ columnWidths, rows }: Sheet, styles: CellStyle[]): string {
  const lastColumn = columnName(columnWidths.length);
  const columns = columnWidths.map((width, i) => {
    const padded = Math.min(width + COLUMN_PADDING, MAX_COLUMN_WIDTH);
    return `<col min="${i + 1}" max="${i + 1}" width="${padded}" customWidth="1"/>`;
  });
  const merges = rows.flatMap(({ merged }, i) =>
    merged && columnWidths.length > 1 ? [`<mergeCell ref="A${i + 1}:${lastColumn}${i + 1}"/>`] : []
  );

  // The order of these elements is fixed by the file format
  return (
    `${XML_HEADER}<worksheet xmlns="${NS_MAIN}">` +
    '<sheetViews><sheetView tabSelected="1" workbookViewId="0"/></sheetViews>' +
    `<cols>${columns.join('')}</cols>` +
    // Format 0 is the default, the ones of the styles follow in their order
    `<sheetData>${rows.map((row, i) => rowXml(row, i + 1, row.style ? styles.indexOf(row.style) + 1 : 0)).join('')}</sheetData>` +
    (merges.length > 0 ? `<mergeCells count="${merges.length}">${merges.join('')}</mergeCells>` : '') +
    // Otherwise Excel marks every phone number with a green triangle
    `<ignoredErrors><ignoredError sqref="A1:${lastColumn}${rows.length}" numberStoredAsText="1"/></ignoredErrors>` +
    '</worksheet>'
  );
}

function stylesXml(styles: CellStyle[]): string {
  const list = (tag: string, items: string[]) => `<${tag} count="${items.length}">${items.join('')}</${tag}>`;
  const all: CellStyle[] = [{}, ...styles];
  const fonts = all.map(
    ({ bold, size = 11 }) =>
      `<font>${bold ? '<b/>' : ''}<sz val="${size}"/><name val="Calibri"/><family val="2"/></font>`
  );
  const fills = all.map(({ fill }) =>
    fill
      ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${fill}"/><bgColor indexed="64"/></patternFill></fill>`
      : '<fill><patternFill patternType="none"/></fill>'
  );
  // The second fill is reserved by Excel, so the ones of the styles start after it
  fills.splice(1, 0, '<fill><patternFill patternType="gray125"/></fill>');
  const formats = all.map(({ centered }, i) => {
    const alignment = centered ? '<alignment horizontal="center" vertical="center"/>' : '';
    return (
      `<xf numFmtId="0" fontId="${i}" fillId="${i === 0 ? 0 : i + 1}" borderId="0" xfId="0" ` +
      `applyFont="1" applyFill="1" applyAlignment="1">${alignment}</xf>`
    );
  });

  return (
    `${XML_HEADER}<styleSheet xmlns="${NS_MAIN}">` +
    list('fonts', fonts) +
    list('fills', fills) +
    list('borders', ['<border><left/><right/><top/><bottom/><diagonal/></border>']) +
    list('cellStyleXfs', ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>']) +
    list('cellXfs', formats) +
    list('cellStyles', ['<cellStyle name="Normal" xfId="0" builtinId="0"/>']) +
    '</styleSheet>'
  );
}

/** Returns the content of the .xlsx file, which is a zip archive of XML files. */
export function writeWorkbook(sheet: Sheet) {
  const styles = [...new Set(sheet.rows.flatMap(({ style }) => style ?? []))];
  const relationships = (...targets: [type: string, target: string][]) =>
    `${XML_HEADER}<Relationships xmlns="${NS_PACKAGE}/relationships">` +
    targets
      .map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${NS_REL}/${type}" Target="${target}"/>`)
      .join('') +
    '</Relationships>';
  const override = (path: string, type: string) =>
    `<Override PartName="${path}" ContentType="${CONTENT_TYPE}.${type}+xml"/>`;

  return zipSync({
    '[Content_Types].xml': strToU8(
      `${XML_HEADER}<Types xmlns="${NS_PACKAGE}/content-types">` +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        override('/xl/workbook.xml', 'sheet.main') +
        override('/xl/styles.xml', 'styles') +
        override('/xl/worksheets/sheet1.xml', 'worksheet') +
        '</Types>'
    ),
    '_rels/.rels': strToU8(relationships(['officeDocument', 'xl/workbook.xml'])),
    'xl/workbook.xml': strToU8(
      `${XML_HEADER}<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}">` +
        `<sheets><sheet name="${escapeXml(sheet.name)}" sheetId="1" r:id="rId1"/></sheets></workbook>`
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      relationships(['worksheet', 'worksheets/sheet1.xml'], ['styles', 'styles.xml'])
    ),
    'xl/styles.xml': strToU8(stylesXml(styles)),
    'xl/worksheets/sheet1.xml': strToU8(sheetXml(sheet, styles)),
  });
}
