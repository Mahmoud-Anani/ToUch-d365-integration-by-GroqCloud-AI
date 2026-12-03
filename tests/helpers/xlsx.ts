import * as ExcelJS from 'exceljs';
import JSZip from 'jszip';

const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

/** Builds a small real .xlsx data URL for attachment tests. */
export async function xlsxDataUrl(rows: unknown[][], sheetName = 'Sheet1'): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  for (const row of rows) sheet.addRow(row);
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = Buffer.from(buffer as ArrayBuffer);
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${bytes.toString('base64')}`;
}

/** Mirrors the non-standard package layout used by D365 Excel exports. */
export async function d365StyleXlsxDataUrl(
  rows: unknown[][],
  sheetName = 'Sheet1',
): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  for (const row of rows) sheet.addRow(row);
  const buffer = await workbook.xlsx.writeBuffer();
  const zip = await JSZip.loadAsync(Buffer.from(buffer as ArrayBuffer));

  const prefixMainElements = (xml: string): string => {
    const prefixed = xml.replace(/<(\/?)(?![A-Za-z_][\w.-]*:)([A-Za-z_][\w.-]*)/g, '<$1x:$2');
    return prefixed.replace(
      /<(x:[A-Za-z_][\w.-]*)([^>]*)>/,
      (_match, tag: string, attributes: string) => `<${tag}${attributes} xmlns:x="${MAIN_NS}">`,
    );
  };

  for (const name of ['xl/workbook.xml', 'xl/sharedStrings.xml', 'xl/styles.xml']) {
    const entry = zip.file(name);
    if (entry) zip.file(name, prefixMainElements(await entry.async('string')));
  }

  const sheetNameEntry = 'xl/worksheets/sheet1.xml';
  const legacySheetEntry = 'xl/worksheets/sheet.xml';
  const sheetXml = prefixMainElements(await zip.file(sheetNameEntry)!.async('string'))
    .replace(/<c\b([^>]*?)(\/?)>/g, (_match, attributes: string, slash: string) => {
      const withoutReference = attributes.replace(/\s+r="[^"]*"/, '');
      return `<c${withoutReference}${slash}>`;
    })
    .replace(
      /<\/x:worksheet>/,
      '<x:tableParts count="1"><x:tablePart r:id="rTable1" /></x:tableParts></x:worksheet>',
    );
  zip.remove(sheetNameEntry);
  zip.file(legacySheetEntry, sheetXml);

  const relsName = 'xl/worksheets/_rels/sheet1.xml.rels';
  const legacyRelsName = 'xl/worksheets/_rels/sheet.xml.rels';
  const relsXml = (await zip.file(relsName)?.async('string') ?? '')
    .replace(
      /<\/Relationships>/,
      '<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="/xl/tables/table.xml" Id="rTable1" /></Relationships>',
    );
  zip.remove(relsName);
  zip.file(legacyRelsName, relsXml);

  const workbookRels = (await zip.file('xl/_rels/workbook.xml.rels')!.async('string'))
    .replace(/Target="[^"]*worksheets\/sheet1\.xml"/, 'Target="/xl/worksheets/sheet.xml"');
  zip.file('xl/_rels/workbook.xml.rels', workbookRels);

  const contentTypes = (await zip.file('[Content_Types].xml')!.async('string'))
    .replace(/\/xl\/worksheets\/sheet1\.xml/g, '/xl/worksheets/sheet.xml')
    .replace(
      /<\/Types>/,
      '<Override PartName="/xl/tables/table.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml" /></Types>',
    );
  zip.file('[Content_Types].xml', contentTypes);

  zip.file(
    'xl/tables/table.xml',
    `<?xml version="1.0" encoding="utf-8"?><x:table xmlns:x="${MAIN_NS}" id="1" name="Table1" displayName="Table1" ref="A1:B2" />`,
  );

  const bytes = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${bytes.toString('base64')}`;
}
