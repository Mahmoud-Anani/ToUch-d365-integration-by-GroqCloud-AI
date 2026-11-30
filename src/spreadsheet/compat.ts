import JSZip from 'jszip';

/**
 * Some ERP exports are .xlsx packages that ExcelJS cannot load directly:
 * they prefix every XML element, name the worksheet `sheet.xml` instead of
 * `sheet1.xml`, omit cell references, and point table relationships at
 * absolute paths. This rewrites those packages into the ordinary layout
 * ExcelJS expects without changing cell values or column order.
 */

const XML_PART = /\.(?:xml|rels)$/i;
const WORKSHEET_PART = /^xl\/worksheets\/sheet\d*\.xml$/i;
const WORKSHEET_RELS_PART = /^xl\/worksheets\/_rels\/sheet\d*\.xml\.rels$/i;
const TABLE_REL = /<Relationship\b[^>]*\bType="[^"]*\/table"[^>]*\/>/g;
const TABLE_PARTS =
  /<tableParts\b[^>]*\/>|<tableParts\b[^>]*>[\s\S]*?<\/tableParts>/g;
const TABLE_OVERRIDE =
  /<Override\b[^>]*\bPartName="\/xl\/tables\/[^"]+"[^>]*\/>/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * ExcelJS matches unprefixed spreadsheet elements such as `sheet` and
 * `sheetData`. Other namespaces (core properties, drawing, relationships)
 * must keep their prefixes or their own xforms stop recognizing them.
 */
function stripMainNamespacePrefixes(xml: string): string {
  const prefixes = new Set<string>();
  const namespacePattern =
    /xmlns:([A-Za-z_][\w.-]*)="http:\/\/schemas\.openxmlformats\.org\/spreadsheetml\/2006\/main"/g;
  let match: RegExpExecArray | null;
  while ((match = namespacePattern.exec(xml))) prefixes.add(match[1]!);
  if (prefixes.size === 0) return xml;

  const names = [...prefixes].sort((a, b) => b.length - a.length).map(escapeRegExp);
  return xml.replace(new RegExp(`<(/?)(${names.join('|')}):`, 'g'), '<$1');
}

function columnName(index: number): string {
  let name = '';
  let value = index;
  while (value > 0) {
    value -= 1;
    name = String.fromCharCode(65 + (value % 26)) + name;
    value = Math.floor(value / 26);
  }
  return name;
}

/** ExcelJS needs `r` attributes to place cells in their original columns. */
function addMissingReferences(xml: string): string {
  let fallbackRow = 0;
  return xml.replace(
    /<row\b([^>]*)(\/>|>([\s\S]*?)<\/row>)/g,
    (_match, attributes: string, ending: string, body = '') => {
      fallbackRow += 1;
      const rowMatch = /\br="(\d+)"/.exec(attributes);
      const rowNumber = rowMatch ? Number(rowMatch[1]) : fallbackRow;
      const rowAttributes = rowMatch ? attributes : `${attributes} r="${rowNumber}"`;
      if (ending === '/>') return `<row${rowAttributes}/>`;

      let column = 0;
      const cells = body.replace(
        /<c\b([^>]*?)(\/?)>/g,
        (_cell: string, cellAttributes: string, slash: string) => {
          column += 1;
          if (/\br="/.test(cellAttributes)) return `<c${cellAttributes}${slash}>`;
          return `<c r="${columnName(column)}${rowNumber}"${cellAttributes}${slash}>`;
        },
      );
      return `<row${rowAttributes}>${cells}</row>`;
    },
  );
}

/** Tables are metadata only; dropping them avoids broken absolute relationships. */
function removeTableParts(xml: string): string {
  return xml.replace(TABLE_PARTS, '').replace(TABLE_REL, '');
}

function normalizeRelationshipTargets(xml: string): string {
  // ExcelJS strips a leading `/xl/` itself. Removing it here would produce a
  // doubled `xl/xl/...` lookup key and silently drop the worksheet.
  return xml.replace(/Target="\/(?!xl\/)([^"]+)"/g, 'Target="$1"');
}

function worksheetSortIndex(name: string): number {
  const match = /sheet(\d*)\.xml$/i.exec(name);
  return match ? Number(match[1] || 0) : Number.MAX_SAFE_INTEGER;
}

function rewritePaths(xml: string, replacements: Map<string, string>): string {
  if (replacements.size === 0) return xml;
  const keys = [...replacements.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(keys.map(escapeRegExp).join('|'), 'g');
  return xml.replace(pattern, (value) => replacements.get(value) ?? value);
}

/** Returns a package ExcelJS can read; normal workbooks are left unchanged. */
export async function normalizeWorkbookForExcelJS(bytes: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(bytes);
  const worksheets = Object.keys(zip.files)
    .filter((name) => WORKSHEET_PART.test(name))
    .sort((a, b) => worksheetSortIndex(a) - worksheetSortIndex(b));

  const renames = new Map<string, string>();
  worksheets.forEach((source, index) => {
    const target = `xl/worksheets/sheet${index + 1}.xml`;
    renames.set(source, target);
    const sourceRels = `xl/worksheets/_rels/${source.split('/').pop()}.rels`;
    if (zip.files[sourceRels]) {
      renames.set(sourceRels, `xl/worksheets/_rels/sheet${index + 1}.xml.rels`);
    }
  });

  const paths = new Map<string, string>();
  for (const [source, target] of renames) {
    paths.set(source, target);
    if (source.startsWith('xl/')) paths.set(source.slice(3), target.slice(3));
  }

  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir || !XML_PART.test(name)) continue;
    let xml = stripMainNamespacePrefixes(await entry.async('string'));
    xml = rewritePaths(xml, paths);
    xml = normalizeRelationshipTargets(xml);
    if (WORKSHEET_PART.test(name)) xml = addMissingReferences(removeTableParts(xml));
    if (WORKSHEET_RELS_PART.test(name)) xml = removeTableParts(xml);
    if (name === '[Content_Types].xml') xml = xml.replace(TABLE_OVERRIDE, '');
    zip.file(name, xml);
  }

  for (const name of Object.keys(zip.files)) {
    if (/^xl\/tables\//i.test(name)) zip.remove(name);
  }

  const normalized = new JSZip();
  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    normalized.file(renames.get(name) ?? name, await entry.async('nodebuffer'));
  }
  return normalized.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
