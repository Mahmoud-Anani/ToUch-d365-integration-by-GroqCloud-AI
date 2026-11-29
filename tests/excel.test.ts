import { describe, expect, it } from 'vitest';
import {
  normalizeExcelFiles,
  pruneStoredExcel,
  publicExcelFiles,
  toExcelModelContext,
  type ChatExcelConfig,
  type ChatExcelFile,
} from '../src/chat/excel';
import { ValidationError } from '../src/errors';
import { xlsxDataUrl } from './helpers/xlsx';

const config: ChatExcelConfig = {
  maxBytes: 4 * 1024 * 1024,
  maxPerMessage: 2,
  maxPerConversation: 2,
  maxRows: 200,
  maxColumns: 40,
  maxCellChars: 200,
  maxContextChars: 20_000,
};

async function file(rows: unknown[][] = [['Product', 'Stock'], ['Widget', 12]]): Promise<string> {
  return xlsxDataUrl(rows, 'Stock');
}

describe('normalizeExcelFiles', () => {
  it('parses a workbook into bounded tabular text', async () => {
    const files = await normalizeExcelFiles(
      [{ url: await file(), name: '  stock\u0007.xlsx  ' }],
      config,
    );
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({
      name: 'stock.xlsx',
      sheetCount: 1,
      rowCount: 2,
      truncated: false,
      mediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    expect(files[0]!.text).toContain('[Stock]');
    expect(files[0]!.text).toContain('Product\tStock');
    expect(files[0]!.text).toContain('Widget\t12');
    expect(files[0]!.id).toEqual(expect.any(String));
  });

  it('honours row limits and marks truncated workbooks', async () => {
    const files = await normalizeExcelFiles(
      [
        await file([
          ['Product', 'Stock'],
          ['Widget', 12],
          ['Gadget', 7],
        ]),
      ],
      { ...config, maxRows: 2 },
    );
    expect(files[0]!.rowCount).toBe(2);
    expect(files[0]!.truncated).toBe(true);
    expect(files[0]!.text).not.toContain('Gadget');
  });

  it('rejects non-array input, too many files and invalid payloads', async () => {
    await expect(normalizeExcelFiles('file', config)).rejects.toThrow(ValidationError);
    await expect(normalizeExcelFiles([await file(), await file(), await file()], config)).rejects.toThrow(
      /at most 2 spreadsheets/,
    );
    await expect(normalizeExcelFiles(['data:image/png;base64,AAAA'], config)).rejects.toThrow(
      /Unsupported spreadsheet/,
    );
    await expect(normalizeExcelFiles(['data:application/octet-stream;base64,AAAA'], config)).rejects.toThrow(
      /does not match/,
    );
    const oversized = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.alloc(config.maxBytes, 1),
    ]);
    await expect(
      normalizeExcelFiles(
        [`data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${oversized.toString('base64')}`],
        config,
      ),
    ).rejects.toThrow(/at most 4 MB/);
  });

  it('rejects a non-workbook zip with a clear validation error', async () => {
    const bytes = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x01, 0x02, 0x03]);
    await expect(
      normalizeExcelFiles(
        [`data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${bytes.toString('base64')}`],
        config,
      ),
    ).rejects.toThrow(/could not be read/);
  });
});

describe('spreadsheet context and storage', () => {
  it('builds model context but strips cell text from public history', async () => {
    const files = await normalizeExcelFiles([{ url: await file(), name: 'stock.xlsx' }], config);
    const context = toExcelModelContext(files, config.maxContextChars);
    expect(context).toContain('Attached spreadsheet: stock.xlsx');
    expect(context).toContain('Widget\t12');

    const [stored] = files;
    const publicFiles = publicExcelFiles([stored as ChatExcelFile]);
    expect(publicFiles?.[0]).toMatchObject({ name: 'stock.xlsx', rowCount: 2 });
    expect(publicFiles?.[0]).not.toHaveProperty('text');
  });

  it('keeps the newest spreadsheet metadata and strips older ones', () => {
    const first = { id: 'old', text: 'old data' } as ChatExcelFile;
    const second = { id: 'new', text: 'new data' } as ChatExcelFile;
    const messages = [{ files: [first] }, { files: [second] }];
    pruneStoredExcel(messages, 1);
    expect(messages[0]!.files).toBeUndefined();
    expect(messages[1]!.files!.map((item) => item.id)).toEqual(['new']);
  });
});
