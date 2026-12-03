import * as ExcelJS from 'exceljs';
import type { CellValue } from 'exceljs';
import { ValidationError } from '../errors';
import { UPLOAD_EXPORT_MAX_ROWS, UPLOAD_MAX_COLUMNS, type UploadColumnKind } from './service';

const MAX_HEADER_CHARS = 200;
const MAX_VALUE_LENGTH = 32_000;
const COLUMN_KEY = /^col_[1-9][0-9]*$/;
const COLUMN_KINDS = new Set<UploadColumnKind>(['number', 'string', 'boolean', 'date', 'unknown']);
const FORMULA_PREFIX = /^[=+\-@]/;

interface ExportColumn {
  key: string;
  label: string;
  kind: UploadColumnKind;
}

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

function safeCell(value: unknown, kind: UploadColumnKind): CellValue | null {
  if (value === null || value === undefined) return null;
  if (kind === 'date' && typeof value === 'string') {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  if (typeof value === 'string') return safeText(value);
  if (typeof value === 'number') return Number.isFinite(value) ? value : safeText(String(value));
  if (typeof value === 'boolean') return value;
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
  if (raw.length > UPLOAD_MAX_COLUMNS) {
    throw new ValidationError(`An export can contain at most ${UPLOAD_MAX_COLUMNS} columns.`);
  }
  return raw.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ValidationError('Each export column must be an object.');
    }
    const value = item as Record<string, unknown>;
    const key = typeof value.key === 'string' ? value.key : '';
    if (!COLUMN_KEY.test(key)) throw new ValidationError('An export column has an invalid key.');
    const label = typeof value.label === 'string' ? safeText(value.label).slice(0, MAX_HEADER_CHARS) : '';
    const kind =
      typeof value.kind === 'string' && COLUMN_KINDS.has(value.kind as UploadColumnKind)
        ? (value.kind as UploadColumnKind)
        : 'unknown';
    return { key, label, kind };
  });
}

function normalizeRecords(raw: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ValidationError('Select at least one row to export.');
  }
  if (raw.length > UPLOAD_EXPORT_MAX_ROWS) {
    throw new ValidationError(
      `You can export at most ${UPLOAD_EXPORT_MAX_ROWS} rows at a time.`,
    );
  }
  return raw.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ValidationError('Each exported row must be an object.');
    }
    return item as Record<string, unknown>;
  });
}

function worksheetName(raw: unknown): string {
  const value = typeof raw === 'string' ? raw : '';
  const cleaned = value
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
  return cleaned && !/^'|'$/.test(cleaned) ? cleaned : 'Uploaded sheet';
}

/** Exports selected rows with the uploaded header text in its original order. */
export async function buildUploadWorkbook(payload: unknown): Promise<Buffer> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('The export request must be an object.');
  }
  const body = payload as Record<string, unknown>;
  const columns = normalizeColumns(body.columns);
  const records = normalizeRecords(body.records);
  if (body.name !== undefined && typeof body.name !== 'string') {
    throw new ValidationError('The export name must be text.');
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Touch Business Intelligence';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(worksheetName(body.sheetName ?? body.name), {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const header = sheet.getRow(1);
  header.values = columns.map((column, index) => column.label || `Column ${index + 1}`);
  header.height = 26;
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6A4B' } };
  header.alignment = { vertical: 'middle', wrapText: true };

  const widths = columns.map((column, index) =>
    Math.max(12, Math.min(48, (column.label || `Column ${index + 1}`).length + 4)),
  );
  for (const record of records) {
    const values = columns.map((column) => safeCell(record[column.key], column.kind));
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
    sheet.getColumn(index + 1).width = widths[index]!;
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

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
