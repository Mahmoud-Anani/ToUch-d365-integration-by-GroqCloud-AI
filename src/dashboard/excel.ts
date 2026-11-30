import * as ExcelJS from 'exceljs';
import type { CellValue } from 'exceljs';
import { ValidationError } from '../errors';

/** Bounds keep exports predictable and the request body safe to process. */
const MAX_EXPORT_ROWS = 1_000;
const MAX_EXPORT_COLUMNS = 100;
const MAX_FIELD_LENGTH = 128;
const MAX_VALUE_LENGTH = 32_000;
const MAX_SEARCH_LENGTH = 2_048;
const FIELD_NAME = /^[A-Za-z_][A-Za-z0-9_.]*$/;
const FORMULA_PREFIX = /^[=+\-@]/;
const COLUMN_KINDS = new Set(['number', 'string', 'boolean', 'date', 'unknown']);

export interface RecordsExportMeta {
  moduleId: string;
  title?: string;
}

interface ExportColumn {
  name: string;
  kind: string;
}

function humanizeField(name: string): string {
  const spaced = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : 'Column';
}

/**
 * Excel evaluates strings beginning with these characters as formulas. Keep
 * exported values literal by forcing them to text with a leading apostrophe.
 */
function safeText(value: string): string {
  const cleaned = Array.from(value)
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .slice(0, MAX_VALUE_LENGTH);
  return FORMULA_PREFIX.test(cleaned) ? `'${cleaned}` : cleaned;
}

function safeCell(value: unknown): CellValue | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return safeText(value);
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
  if (typeof value === 'boolean' || value instanceof Date) return value;
  try {
    return safeText(JSON.stringify(value));
  } catch {
    return '';
  }
}

function normalizeColumns(raw: unknown): ExportColumn[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ValidationError('No columns were provided for the export.');
  }
  if (raw.length > MAX_EXPORT_COLUMNS) {
    throw new ValidationError(`An export can contain at most ${MAX_EXPORT_COLUMNS} columns.`);
  }
  return raw.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ValidationError('Each export column must be an object.');
    }
    const value = item as Record<string, unknown>;
    const name = typeof value.name === 'string' ? value.name.trim() : '';
    if (!FIELD_NAME.test(name) || name.length > MAX_FIELD_LENGTH) {
      throw new ValidationError('An export column has an invalid field name.');
    }
    const kind = typeof value.kind === 'string' && COLUMN_KINDS.has(value.kind) ? value.kind : 'unknown';
    return { name, kind };
  });
}

function normalizeRecords(raw: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ValidationError('Select at least one row to export.');
  }
  if (raw.length > MAX_EXPORT_ROWS) {
    throw new ValidationError(`You can export at most ${MAX_EXPORT_ROWS} rows at a time.`);
  }
  return raw.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ValidationError('Each exported row must be an object.');
    }
    return item as Record<string, unknown>;
  });
}

function normalizeSearch(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') throw new ValidationError('The export search must be text.');
  return safeText(raw.slice(0, MAX_SEARCH_LENGTH));
}

function worksheetName(meta: RecordsExportMeta): string {
  const source = meta.title || meta.moduleId || 'Records';
  const cleaned = source
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
  return cleaned && !/^'|'$/.test(cleaned) ? cleaned : 'Records';
}

/**
 * Builds a formatted .xlsx workbook from the rows the user selected in the
 * read-only records table. The payload is treated as untrusted: sizes are
 * bounded, control characters are removed and formula-like text is escaped.
 */
export async function buildRecordsWorkbook(
  payload: unknown,
  meta: RecordsExportMeta,
): Promise<Buffer> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('The export request must be an object.');
  }
  const body = payload as Record<string, unknown>;
  if (body.moduleId !== meta.moduleId) {
    throw new ValidationError('The export does not match the requested module.');
  }

  const columns = normalizeColumns(body.columns);
  const records = normalizeRecords(body.records);
  const search = normalizeSearch(body.search);
  const exportedAt = new Date().toISOString();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Touch Business Intelligence';
  workbook.created = new Date(exportedAt);

  const sheet = workbook.addWorksheet(worksheetName(meta), {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const header = sheet.getRow(1);
  header.values = columns.map((column) => humanizeField(column.name));
  header.height = 26;
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6A4B' } };
  header.alignment = { vertical: 'middle', wrapText: true };

  const widths = columns.map((column) => humanizeField(column.name).length + 4);
  for (const record of records) {
    const values = columns.map((column) => safeCell(record[column.name]));
    sheet.addRow(values);
    columns.forEach((column, index) => {
      const value = values[index];
      if (typeof value === 'string') {
        widths[index] = Math.max(widths[index]!, Math.min(value.length + 2, 48));
      } else if (typeof value === 'number') {
        widths[index] = Math.max(widths[index]!, Math.min(String(value).length + 4, 48));
      }
    });
  }

  columns.forEach((column, index) => {
    sheet.getColumn(index + 1).width = Math.max(12, Math.min(48, widths[index] ?? 12));
    if (column.kind === 'number') {
      for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
        sheet.getRow(rowNumber).getCell(index + 1).numFmt = '#,##0.##';
      }
    }
  });
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: sheet.rowCount, column: columns.length },
  };

  const info = workbook.addWorksheet('Export info');
  info.addRow(['Touch Business Intelligence — records export']).font = { bold: true, size: 13 };
  info.addRow([]);
  info.addRow(['Module', meta.moduleId]);
  info.addRow(['Exported at', exportedAt]);
  info.addRow(['Rows exported', records.length]);
  info.addRow(['Columns exported', columns.length]);
  info.addRow(['Search context', search || 'None']);
  info.addRow(['Source', 'Read-only Dynamics 365 records']);
  info.getColumn(1).width = 22;
  info.getColumn(2).width = 64;

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
