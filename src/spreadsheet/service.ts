import { randomUUID } from 'node:crypto';
import * as ExcelJS from 'exceljs';
import type { CellValue } from 'exceljs';
import { ValidationError } from '../errors';
import { normalizeWorkbookForExcelJS } from './compat';

/** The uploaded table is a virtual scan target, not a D365 dashboard module. */
export const UPLOAD_SCAN_MODEL_ID = 'uploaded-sheet';

export const UPLOAD_MAX_BYTES = 64 * 1024 * 1024;
export const UPLOAD_MAX_ROWS = 20_000;
export const UPLOAD_MAX_COLUMNS = 100;
export const UPLOAD_MAX_CELL_CHARS = 1_000;
export const UPLOAD_EXPORT_MAX_ROWS = 1_000;

export type UploadColumnKind = 'number' | 'string' | 'boolean' | 'date' | 'unknown';

export interface UploadColumn {
  /** Stable internal key; never shown to the user. */
  key: string;
  /** Exact header text from the uploaded sheet, in original column order. */
  label: string;
  kind: UploadColumnKind;
}

export type UploadCell = string | number | boolean | null;

export interface UploadedSheet {
  id: string;
  name: string;
  sheetName: string;
  columns: UploadColumn[];
  rows: Array<Record<string, UploadCell>>;
  rowCount: number;
  truncated: boolean;
  /** Other workbook sheets that were skipped in workbook order. */
  ignoredSheets: string[];
}

const DATA_URL_PATTERN =
  /^data:(application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|application\/vnd\.ms-excel\.sheet\.macroEnabled\.12|application\/octet-stream);base64,([A-Za-z0-9+/]+={0,2})$/i;
const MAX_NAME_CHARS = 120;
const MAX_HEADER_CHARS = 200;
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

interface NormalizedCell {
  value: UploadCell;
  kind: UploadColumnKind;
}

function cleanText(raw: string, maxChars: number): string {
  return Array.from(raw)
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim()
    .slice(0, maxChars);
}

function cleanName(raw: string | undefined, fallback: string): string {
  return cleanText(raw ?? '', MAX_NAME_CHARS) || fallback;
}

function normalizeMediaType(raw: string, name: string): void {
  const value = raw.toLowerCase();
  if (value === 'application/octet-stream') {
    if (/\.xls[mx]$/i.test(name)) return;
    throw new ValidationError('Unsupported spreadsheet type. Use an .xlsx or .xlsm file.');
  }
  if (
    value === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    value === 'application/vnd.ms-excel.sheet.macroenabled.12'
  ) {
    return;
  }
  throw new ValidationError('Unsupported spreadsheet type. Use an .xlsx or .xlsm file.');
}

function normalizeCell(value: CellValue | undefined): NormalizedCell {
  if (value === null || value === undefined) return { value: null, kind: 'unknown' };
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? { value: null, kind: 'unknown' }
      : { value: value.toISOString(), kind: 'date' };
  }
  if (typeof value === 'string') {
    return { value: cleanText(value, UPLOAD_MAX_CELL_CHARS), kind: 'string' };
  }
  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? { value, kind: 'number' }
      : { value: String(value), kind: 'string' };
  }
  if (typeof value === 'boolean') return { value, kind: 'boolean' };
  if (typeof value === 'object') {
    const record = value as unknown as Record<string, unknown>;
    if ('result' in record) return normalizeCell(record.result as CellValue | undefined);
    if ('richText' in record && Array.isArray(record.richText)) {
      const text = record.richText
        .map((part) =>
          part && typeof part === 'object' && 'text' in part
            ? String((part as { text?: unknown }).text ?? '')
            : '',
        )
        .join('');
      return normalizeCell(text);
    }
    if ('text' in record) return normalizeCell(String(record.text ?? ''));
    if ('error' in record) return normalizeCell(String(record.error ?? ''));
    if ('formula' in record) return normalizeCell(String(record.formula ?? ''));
  }
  try {
    return { value: cleanText(JSON.stringify(value), UPLOAD_MAX_CELL_CHARS), kind: 'string' };
  } catch {
    return { value: null, kind: 'unknown' };
  }
}

function hasCellValue(value: UploadCell): boolean {
  return value !== null && value !== '';
}

/**
 * ExcelJS keeps hidden and formatting-only sheets in `workbook.worksheets`, so
 * a "single sheet" file can look like several sheets to the parser. Only a
 * visible sheet with at least one real cell value counts as a data sheet.
 * When several qualify, workbook order decides which one is used.
 */
function sheetHasData(sheet: ExcelJS.Worksheet): boolean {
  const rowLimit = Math.min(sheet.rowCount, UPLOAD_MAX_ROWS + 2);
  for (let rowNumber = 1; rowNumber <= rowLimit; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    for (let column = 1; column <= UPLOAD_MAX_COLUMNS; column += 1) {
      const cell = normalizeCell(row.getCell(column).value as CellValue | undefined);
      if (hasCellValue(cell.value)) return true;
    }
  }
  return false;
}

function selectDataSheet(
  workbook: ExcelJS.Workbook,
): { sheet: ExcelJS.Worksheet; ignoredSheets: string[] } {
  const sheets = workbook.worksheets;
  let selected: ExcelJS.Worksheet | undefined;
  for (const sheet of sheets) {
    if (sheet.state === 'visible' && sheetHasData(sheet)) {
      selected = sheet;
      break;
    }
  }
  if (!selected) {
    throw new ValidationError('The uploaded workbook has no visible sheet with readable data.');
  }
  return {
    sheet: selected,
    ignoredSheets: sheets.filter((sheet) => sheet !== selected).map((sheet) => sheet.name),
  };
}

function decodeWorkbook(raw: unknown): { name: string; bytes: Buffer } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('The upload request must include a spreadsheet data URL.');
  }
  const body = raw as Record<string, unknown>;
  if (typeof body.url !== 'string') {
    throw new ValidationError('The spreadsheet data URL is required.');
  }
  const match = DATA_URL_PATTERN.exec(body.url.trim());
  if (!match) {
    throw new ValidationError('Unsupported spreadsheet format. Use an .xlsx or .xlsm file.');
  }
  const name = cleanName(typeof body.name === 'string' ? body.name : undefined, 'Spreadsheet.xlsx');
  if (!/\.xls[mx]$/i.test(name)) {
    throw new ValidationError('Unsupported spreadsheet type. Use an .xlsx or .xlsm file.');
  }
  normalizeMediaType(match[1]!, name);
  const bytes = Buffer.from(match[2]!, 'base64');
  if (bytes.length === 0) throw new ValidationError('The uploaded spreadsheet is empty.');
  if (bytes.length > UPLOAD_MAX_BYTES) {
    throw new ValidationError(
      `Spreadsheets must be at most ${Math.floor(UPLOAD_MAX_BYTES / 1024 / 1024)} MB.`,
    );
  }
  if (
    bytes.length < ZIP_SIGNATURE.length ||
    !bytes.subarray(0, ZIP_SIGNATURE.length).equals(ZIP_SIGNATURE)
  ) {
    throw new ValidationError('The uploaded file does not match its declared type.');
  }
  return { name, bytes };
}

function inferColumnKind(rows: NormalizedCell[][], index: number): UploadColumnKind {
  const kinds = new Set<UploadColumnKind>();
  for (const cells of rows) {
    const cell = cells[index];
    if (cell && hasCellValue(cell.value) && cell.kind !== 'unknown') kinds.add(cell.kind);
  }
  return kinds.size === 1 ? [...kinds][0]! : 'unknown';
}

async function loadWorkbook(bytes: Buffer): Promise<ExcelJS.Workbook> {
  const direct = new ExcelJS.Workbook();
  try {
    await direct.xlsx.load(bytes as never);
    if (direct.worksheets.length > 0) return direct;
  } catch {
    // Try the ERP-export compatibility layout below.
  }

  try {
    const compatible = await normalizeWorkbookForExcelJS(bytes);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(compatible as never);
    return workbook;
  } catch {
    throw new ValidationError('The spreadsheet could not be read. Use a valid .xlsx or .xlsm file.');
  }
}

/**
 * Parses the workbook's first visible data worksheet into ordered columns and
 * row objects. Hidden, empty, and later sheets are ignored. Column keys are
 * internal (`col_1`, `col_2`, …); labels keep the uploaded header text so
 * exports can reproduce the original header row and column order.
 */
export async function parseUploadedWorkbook(raw: unknown): Promise<UploadedSheet> {
  const { name, bytes } = decodeWorkbook(raw);
  const workbook = await loadWorkbook(bytes);
  const { sheet, ignoredSheets } = selectDataSheet(workbook);
  const populated: NormalizedCell[][] = [];
  const maxRowToRead = Math.min(sheet.rowCount, UPLOAD_MAX_ROWS + 2);
  let tooManyRows = false;

  for (let rowNumber = 1; rowNumber <= maxRowToRead; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const cells: NormalizedCell[] = [];
    for (let column = 1; column <= UPLOAD_MAX_COLUMNS; column += 1) {
      cells.push(normalizeCell(row.getCell(column).value as CellValue | undefined));
    }
    if (!cells.some((cell) => hasCellValue(cell.value))) continue;
    populated.push(cells);
    if (populated.length > UPLOAD_MAX_ROWS + 1) {
      tooManyRows = true;
      break;
    }
  }

  if (populated.length === 0) {
    throw new ValidationError('The uploaded sheet has no readable data.');
  }

  const header = populated[0]!;
  const dataRows = populated.slice(1, UPLOAD_MAX_ROWS + 1);
  const truncated = tooManyRows || sheet.columnCount > UPLOAD_MAX_COLUMNS || dataRows.length < populated.length - 1;

  let usedColumns = 0;
  for (const cells of populated) {
    for (let index = cells.length - 1; index >= 0; index -= 1) {
      if (hasCellValue(cells[index]!.value)) {
        usedColumns = Math.max(usedColumns, index + 1);
        break;
      }
    }
  }
  if (usedColumns === 0) {
    throw new ValidationError('The uploaded sheet has no readable headers.');
  }

  const columns: UploadColumn[] = [];
  for (let index = 0; index < usedColumns; index += 1) {
    const headerValue = header[index]?.value;
    const label = hasCellValue(headerValue ?? null)
      ? cleanText(String(headerValue), MAX_HEADER_CHARS) || `Column ${index + 1}`
      : `Column ${index + 1}`;
    columns.push({ key: `col_${index + 1}`, label, kind: 'unknown' });
  }

  const rows = dataRows.map((cells) => {
    const record: Record<string, UploadCell> = {};
    for (const [index, column] of columns.entries()) {
      record[column.key] = cells[index]?.value ?? null;
    }
    return record;
  });
  for (const [index, column] of columns.entries()) {
    column.kind = inferColumnKind(dataRows, index);
  }

  return {
    id: randomUUID(),
    name,
    sheetName: cleanName(sheet.name, 'Sheet1'),
    columns,
    rows,
    rowCount: rows.length,
    truncated,
    ignoredSheets,
  };
}
