import * as ExcelJS from 'exceljs';

/** Builds a small real .xlsx data URL for attachment tests. */
export async function xlsxDataUrl(rows: unknown[][], sheetName = 'Sheet1'): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  for (const row of rows) sheet.addRow(row);
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = Buffer.from(buffer as ArrayBuffer);
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${bytes.toString('base64')}`;
}
