import { randomUUID } from 'node:crypto';
import * as ExcelJS from 'exceljs';
import type { CellValue } from 'exceljs';
import { ValidationError } from '../errors';

/**
 * Excel files arrive as base64 data URLs. The workbook is parsed on the
 * server; only a bounded tabular text projection is stored and sent to the
 * model. The original binary payload is never retained in chat history.
 */
export type ChatExcelMediaType =
  | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  | 'application/vnd.ms-excel.sheet.macroEnabled.12'
  | 'application/octet-stream';

export interface ChatExcelFile {
  id: string;
  name: string;
  mediaType: ChatExcelMediaType;
  bytes: number;
  sheetCount: number;
  rowCount: number;
  truncated: boolean;
  /** Bounded TSV projection of the sheets, used as model context. */
  text: string;
}

export type PublicChatExcelFile = Omit<ChatExcelFile, 'text'>;

export interface ChatExcelConfig {
  maxBytes: number;
  maxPerMessage: number;
  maxPerConversation: number;
  maxRows: number;
  maxColumns: number;
  maxCellChars: number;
  maxContextChars: number;
}

const DATA_URL_PATTERN =
  /^data:(application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|application\/vnd\.ms-excel\.sheet\.macroEnabled\.12|application\/octet-stream);base64,([A-Za-z0-9+/]+={0,2})$/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const CELL_CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;
const MAX_NAME_CHARS = 120;
const MAX_SHEETS = 10;
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

function cleanName(raw: string | undefined): string {
  const value = (raw ?? '').replace(CONTROL_CHARS, '').trim().slice(0, MAX_NAME_CHARS);
  return value || 'Spreadsheet.xlsx';
}

function normaliseMediaType(raw: string, name: string): ChatExcelMediaType {
  const value = raw.toLowerCase();
  if (value === 'application/octet-stream') {
    if (/\.xlsm$/i.test(name)) return 'application/vnd.ms-excel.sheet.macroEnabled.12';
    if (/\.xlsx$/i.test(name)) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    throw new ValidationError('Unsupported spreadsheet type. Use an .xlsx or .xlsm file.');
  }
  if (value === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') return value;
  if (value === 'application/vnd.ms-excel.sheet.macroenabled.12') {
    return 'application/vnd.ms-excel.sheet.macroEnabled.12';
  }
  throw new ValidationError('Unsupported spreadsheet type. Use an .xlsx or .xlsm file.');
}

function formatCell(value: CellValue | undefined, maxChars: number): string {
  if (value === null || value === undefined) return '';
  let raw: string;
  if (value instanceof Date) {
    raw = Number.isNaN(value.getTime()) ? '' : value.toISOString();
  } else if (typeof value === 'object') {
    const record = value as unknown as Record<string, unknown>;
    if ('result' in record) raw = formatCell(record.result as CellValue | undefined, maxChars);
    else if ('richText' in record && Array.isArray(record.richText)) {
      raw = record.richText
        .map((part) => (part && typeof part === 'object' && 'text' in part ? String((part as { text?: unknown }).text ?? '') : ''))
        .join('');
    } else if ('text' in record) raw = String(record.text ?? '');
    else if ('error' in record) raw = String(record.error ?? '');
    else raw = '';
  } else {
    raw = String(value);
  }
  return raw.replace(CELL_CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, maxChars);
}

function appendCell(text: string, value: string, first: boolean): string {
  return `${text}${first ? '' : '\t'}${value}`;
}

async function parseWorkbook(
  bytes: Buffer,
  config: ChatExcelConfig,
): Promise<{ text: string; sheetCount: number; rowCount: number; truncated: boolean }> {
  const workbook = new ExcelJS.Workbook();
  try {
    // ExcelJS's bundled Buffer typing predates Node's generic Buffer<ArrayBufferLike>.
    await workbook.xlsx.load(bytes as never);
  } catch {
    throw new ValidationError('The attached spreadsheet could not be read. Use a valid .xlsx or .xlsm file.');
  }

  const sheets = workbook.worksheets.slice(0, MAX_SHEETS);
  let rowCount = 0;
  let truncated = sheets.length < workbook.worksheets.length;
  let limitReached = false;
  let current = '';

  for (const sheet of sheets) {
    if (limitReached) {
      truncated = true;
      break;
    }
    const sheetName = cleanName(sheet.name).replace(CELL_CONTROL_CHARS, ' ');
    const available = config.maxRows - rowCount;
    if (available <= 0) {
      truncated = true;
      break;
    }
    const sheetRowCount = Math.min(sheet.rowCount, available);
    if (sheet.rowCount > available) truncated = true;
    if (sheet.columnCount > config.maxColumns) truncated = true;

    const lines: string[] = [`[${sheetName}]`];
    for (let rowNumber = 1; rowNumber <= sheetRowCount; rowNumber += 1) {
      const row = sheet.getRow(rowNumber);
      let line = '';
      let first = true;
      for (let column = 1; column <= Math.min(sheet.columnCount, config.maxColumns); column += 1) {
        line = appendCell(line, formatCell(row.getCell(column).value, config.maxCellChars), first);
        first = false;
      }
      lines.push(line);
      rowCount += 1;
    }
    if (sheet.rowCount === 0) lines.push('(empty sheet)');

    const block = lines.join('\n');
    if (current.length + (current ? '\n\n' : '').length + block.length > config.maxContextChars) {
      const remaining = Math.max(0, config.maxContextChars - current.length - 2);
      if (remaining > 0) current += `${current ? '\n\n' : ''}${block.slice(0, remaining)}`;
      truncated = true;
      limitReached = true;
      break;
    }
    current += `${current ? '\n\n' : ''}${block}`;
  }

  if (!current.trim()) throw new ValidationError('The attached spreadsheet has no readable data.');
  return { text: current, sheetCount: workbook.worksheets.length, rowCount, truncated };
}

async function decodeExcel(value: unknown, config: ChatExcelConfig): Promise<ChatExcelFile> {
  let url = '';
  let rawName: string | undefined;
  if (typeof value === 'string') {
    url = value;
  } else if (value && typeof value === 'object' && !Array.isArray(value)) {
    const item = value as Record<string, unknown>;
    if (typeof item.url !== 'string') throw new ValidationError('Each spreadsheet must include a data URL.');
    url = item.url;
    if (typeof item.name === 'string') rawName = item.name;
  } else {
    throw new ValidationError('Each spreadsheet must be a data URL.');
  }

  const match = DATA_URL_PATTERN.exec(url.trim());
  if (!match) {
    throw new ValidationError('Unsupported spreadsheet format. Use an .xlsx or .xlsm data URL.');
  }
  const name = cleanName(rawName);
  const mediaType = normaliseMediaType(match[1]!, name);
  const bytes = Buffer.from(match[2]!, 'base64');
  if (bytes.length === 0) throw new ValidationError('An attached spreadsheet is empty.');
  if (bytes.length > config.maxBytes) {
    throw new ValidationError(`Each spreadsheet must be at most ${Math.floor(config.maxBytes / 1024 / 1024)} MB.`);
  }
  if (bytes.length < ZIP_SIGNATURE.length || !bytes.subarray(0, ZIP_SIGNATURE.length).equals(ZIP_SIGNATURE)) {
    throw new ValidationError('An attached spreadsheet does not match its declared type.');
  }

  const parsed = await parseWorkbook(bytes, config);
  return {
    id: randomUUID(),
    name,
    mediaType,
    bytes: bytes.length,
    sheetCount: parsed.sheetCount,
    rowCount: parsed.rowCount,
    truncated: parsed.truncated,
    text: parsed.text,
  };
}

/** Validates untrusted spreadsheet input before it reaches the parser. */
export async function normalizeExcelFiles(raw: unknown, config: ChatExcelConfig): Promise<ChatExcelFile[]> {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new ValidationError('"files" must be an array.');
  if (raw.length > config.maxPerMessage) {
    throw new ValidationError(`You can attach at most ${config.maxPerMessage} spreadsheets per message.`);
  }
  const files: ChatExcelFile[] = [];
  for (const item of raw) {
    files.push(await decodeExcel(item, config));
  }
  return files;
}

/** Spreadsheet content is text context, not a multimodal payload. */
export function toExcelModelContext(files: ChatExcelFile[] | undefined, maxChars: number): string | undefined {
  if (!files || files.length === 0) return undefined;
  const blocks = files.map(
    (file) =>
      `Attached spreadsheet: ${file.name}${file.truncated ? ' (first rows/columns only)' : ''}\n${file.text}`,
  );
  const joined = blocks.join('\n\n');
  return joined.length > maxChars ? `${joined.slice(0, maxChars)}…` : joined;
}

/** Public history keeps attachment metadata, never the extracted cell values. */
export function publicExcelFiles(files: ChatExcelFile[] | undefined): PublicChatExcelFile[] | undefined {
  if (!files || files.length === 0) return undefined;
  return files.map(({ text: _text, ...file }) => file);
}

/** Bound persisted spreadsheet text the same way image payloads are bounded. */
export function pruneStoredExcel<T extends { files?: ChatExcelFile[] }>(messages: T[], maxFiles: number): void {
  let seen = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const files = messages[index]?.files;
    if (!files || files.length === 0) continue;
    seen += files.length;
    if (seen > maxFiles) {
      const keep = Math.max(0, files.length - (seen - maxFiles));
      if (keep === 0) delete messages[index]!.files;
      else messages[index]!.files = files.slice(-keep);
    }
  }
}
