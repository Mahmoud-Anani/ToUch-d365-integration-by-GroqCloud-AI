import { describe, expect, it } from 'vitest';
import request from 'supertest';
import * as ExcelJS from 'exceljs';
import { createApp } from '../src/app';
import { createRuntime } from '../src/runtime';
import { UPLOAD_SCAN_MODEL_ID } from '../src/spreadsheet/service';
import { catalogData, TEST_PASSWORD, testConfig, testLogger } from './helpers';
import { d365StyleXlsxDataUrl, xlsxDataUrl } from './helpers/xlsx';

function createTestServices(overrides: Record<string, string | undefined> = {}) {
  const config = testConfig({
    APP_TRUST_USER_HEADER: 'true',
    ...overrides,
  });
  const { logger } = testLogger();
  return createRuntime(config, { initialCatalog: catalogData(), logger });
}

async function signIn(app: ReturnType<typeof createApp>) {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/login')
    .send({ username: 'test', password: TEST_PASSWORD })
    .expect(200);
  return agent;
}

async function dataUrl(rows: unknown[][], sheetName = 'Stock'): Promise<string> {
  return xlsxDataUrl(rows, sheetName);
}

async function workbookDataUrl(workbook: ExcelJS.Workbook): Promise<string> {
  const buffer = await workbook.xlsx.writeBuffer();
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(buffer as ArrayBuffer).toString('base64')}`;
}

describe('single-sheet spreadsheet upload and export', () => {
  it('parses the header row and cells in their original column order', async () => {
    const app = createApp(createTestServices());
    const agent = await signIn(app);
    const url = await dataUrl([
      ['Item Code', 'Description', 'Qty'],
      ['A-100', 'Widget', 12],
      ['B-200', 'Spare part', 3],
    ]);

    const uploaded = await agent
      .post('/api/spreadsheets/upload')
      .send({ name: 'Stock.xlsx', url })
      .expect(200);

    expect(uploaded.body).toMatchObject({
      name: 'Stock.xlsx',
      sheetName: 'Stock',
      rowCount: 2,
      truncated: false,
    });
    expect(uploaded.body.columns).toEqual([
      { key: 'col_1', label: 'Item Code', kind: 'string' },
      { key: 'col_2', label: 'Description', kind: 'string' },
      { key: 'col_3', label: 'Qty', kind: 'number' },
    ]);
    expect(uploaded.body.rows).toEqual([
      { col_1: 'A-100', col_2: 'Widget', col_3: 12 },
      { col_1: 'B-200', col_2: 'Spare part', col_3: 3 },
    ]);
  });

  it('reads D365-style exports with prefixed XML and non-standard sheet paths', async () => {
    const app = createApp(createTestServices());
    const agent = await signIn(app);
    const url = await d365StyleXlsxDataUrl(
      [
        ['Item number', 'Product name'],
        ['4401', 'Proseware 50W Car Radio'],
      ],
      'D365 Export',
    );

    const uploaded = await agent
      .post('/api/spreadsheets/upload')
      .send({ name: 'DynamicsExport.xlsx', url })
      .expect(200);

    expect(uploaded.body.sheetName).toBe('D365 Export');
    expect(uploaded.body.columns).toEqual([
      { key: 'col_1', label: 'Item number', kind: 'string' },
      { key: 'col_2', label: 'Product name', kind: 'string' },
    ]);
    expect(uploaded.body.rows).toEqual([
      { col_1: '4401', col_2: 'Proseware 50W Car Radio' },
    ]);
  });

  it('uses the first data sheet in multi-sheet workbooks and rejects invalid payloads', async () => {
    const app = createApp(createTestServices());
    const url = await dataUrl([['Code'], ['A-100']]);
    await request(app).post('/api/spreadsheets/upload').send({ url }).expect(401);

    const agent = await signIn(app);
    const workbook = new ExcelJS.Workbook();
    const first = workbook.addWorksheet('First');
    first.addRow(['Code']);
    first.addRow(['A-100']);
    const second = workbook.addWorksheet('Second');
    second.addRow(['Code']);
    second.addRow(['B-200']);
    const multi = await agent
      .post('/api/spreadsheets/upload')
      .send({ name: 'Two sheets.xlsx', url: await workbookDataUrl(workbook) })
      .expect(200);

    expect(multi.body.sheetName).toBe('First');
    expect(multi.body.rows).toEqual([{ col_1: 'A-100' }]);
    expect(multi.body.ignoredSheets).toEqual(['Second']);
    await agent.post('/api/spreadsheets/upload').send({ name: 'Bad.txt', url }).expect(400);
  });

  it('skips leading empty sheets and uses the first sheet that has data', async () => {
    const app = createApp(createTestServices());
    const agent = await signIn(app);
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet('Cover');
    const data = workbook.addWorksheet('Data');
    data.addRow(['Code']);
    data.addRow(['A-100']);

    const uploaded = await agent
      .post('/api/spreadsheets/upload')
      .send({ name: 'Cover plus data.xlsx', url: await workbookDataUrl(workbook) })
      .expect(200);

    expect(uploaded.body.sheetName).toBe('Data');
    expect(uploaded.body.ignoredSheets).toEqual(['Cover']);
  });

  it('ignores hidden and empty helper sheets and parses the only data sheet', async () => {
    const app = createApp(createTestServices());
    const agent = await signIn(app);
    const workbook = new ExcelJS.Workbook();
    const data = workbook.addWorksheet('Data');
    data.addRow(['Item Code', 'Qty']);
    data.addRow(['A-100', 2]);
    const blank = workbook.addWorksheet('Blank');
    blank.getCell('A1').font = { bold: true };
    workbook.addWorksheet('Config', { state: 'hidden' }).addRow(['Setting', 'On']);
    workbook.addWorksheet('Meta', { state: 'veryHidden' }).addRow(['Version', 1]);

    const uploaded = await agent
      .post('/api/spreadsheets/upload')
      .send({ name: 'With helpers.xlsx', url: await workbookDataUrl(workbook) })
      .expect(200);

    expect(uploaded.body.sheetName).toBe('Data');
    expect(uploaded.body.rowCount).toBe(1);
    expect(uploaded.body.columns).toEqual([
      { key: 'col_1', label: 'Item Code', kind: 'string' },
      { key: 'col_2', label: 'Qty', kind: 'number' },
    ]);
    expect(uploaded.body.rows).toEqual([{ col_1: 'A-100', col_2: 2 }]);
    expect(uploaded.body.ignoredSheets).toEqual(['Blank', 'Config', 'Meta']);
  });

  it('exports selected rows with the uploaded header and column order preserved', async () => {
    const app = createApp(createTestServices());
    const agent = await signIn(app);
    const url = await dataUrl([
      ['Item Code', 'Description', 'Qty'],
      ['A-100', 'Widget', 12],
      ['B-200', '=HYPERLINK("http://bad")', 3],
    ]);
    const uploaded = await agent
      .post('/api/spreadsheets/upload')
      .send({ name: 'Stock.xlsx', url })
      .expect(200);

    const exported = await agent
      .post('/api/spreadsheets/export')
      .send({
        name: 'Stock.xlsx',
        sheetName: uploaded.body.sheetName,
        columns: uploaded.body.columns,
        records: [uploaded.body.rows[1], uploaded.body.rows[0]],
      })
      .expect(200)
      .expect('Content-Type', /spreadsheetml\.sheet/)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
        res.on('error', (error: Error) => callback(error, undefined));
      });

    expect(String(exported.headers['content-disposition'])).toMatch(
      /^attachment; filename="Stock-selected-\d{4}-\d{2}-\d{2}\.xlsx"$/,
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(exported.body as never);
    expect(workbook.worksheets).toHaveLength(1);
    const sheet = workbook.worksheets[0]!;
    expect(sheet.name).toBe('Stock');
    expect(sheet.getCell(1, 1).value).toBe('Item Code');
    expect(sheet.getCell(1, 2).value).toBe('Description');
    expect(sheet.getCell(1, 3).value).toBe('Qty');
    expect(sheet.getCell(2, 1).value).toBe('B-200');
    expect(sheet.getCell(2, 2).value).toBe(`'=HYPERLINK("http://bad")`);
    expect(sheet.getCell(3, 1).value).toBe('A-100');
    expect(sheet.getCell(3, 3).value).toBe(12);
    expect(sheet.rowCount).toBe(3);
    expect(sheet.views[0]?.state).toBe('frozen');
  });

  it('requires a selection and rejects malformed export payloads', async () => {
    const app = createApp(createTestServices());
    await request(app)
      .post('/api/spreadsheets/export')
      .send({ columns: [{ key: 'col_1', label: 'Code' }], records: [{ col_1: 'A' }] })
      .expect(401);

    const agent = await signIn(app);
    await agent
      .post('/api/spreadsheets/export')
      .send({ columns: [], records: [] })
      .expect(400);
    await agent
      .post('/api/spreadsheets/export')
      .send({ columns: [{ key: 'bad-key', label: 'Code' }], records: [{ col_1: 'A' }] })
      .expect(400);
  });

  it('allows the uploaded sheet to be a phone scan target', async () => {
    const services = createTestServices({
      DEVICE_CONNECTION_LAN_IP: '192.168.137.23',
      TRUST_PROXY: 'true',
    });
    const app = createApp(services);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'test', password: TEST_PASSWORD })
      .expect(200);
    const cookie = String(login.headers['set-cookie']).split(';')[0];

    const created = await request(app)
      .post('/api/device-connections/sessions')
      .set('Cookie', cookie)
      .set('X-Forwarded-Proto', 'https')
      .send({ modelId: UPLOAD_SCAN_MODEL_ID, connectionType: 'qr-session' })
      .expect(201);

    expect(created.body.session.modelId).toBe(UPLOAD_SCAN_MODEL_ID);
    expect(created.body.pairingUrl).toContain('/device-scan/');
  });
});
