/**
 * Minimal, dependency-free PDF 1.4 text report generator (Helvetica, WinAnsi-safe).
 * Suitable for tabular analytical exports; no embedded images or RTL shaping.
 */
export interface PdfColumn {
  header: string;
  key: string;
  width: number;
}

function escapePdfText(value: string): string {
  // Replace unsupported control / non-Latin characters so the PDF stays valid.
  const ascii = value.replace(/[^\x20-\x7E]/g, '?');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(value: string, maxChars: number): string[] {
  const words = value.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export function buildPdfReport(options: {
  title: string;
  subtitle: string;
  generatedAt: string;
  columns: PdfColumn[];
  rows: Array<Record<string, unknown>>;
  notes?: string[];
}): Buffer {
  const pageWidth = 842; // A4 landscape in points
  const pageHeight = 595;
  const margin = 36;
  const rowHeight = 18;
  const usableWidth = pageWidth - margin * 2;
  const totalWidth = options.columns.reduce((s, c) => s + c.width, 0) || 1;
  const scale = usableWidth / totalWidth;
  const linesPerPage = Math.floor((pageHeight - margin * 2 - 100) / rowHeight);
  const pages: string[][] = [];
  let current: string[] = [
    `BT /F2 16 Tf ${margin} ${pageHeight - margin - 10} Td (${escapePdfText(options.title)}) Tj ET`,
    `BT /F1 9 Tf ${margin} ${pageHeight - margin - 28} Td (${escapePdfText(options.subtitle)}) Tj ET`,
    `BT /F1 8 Tf ${margin} ${pageHeight - margin - 42} Td (Generated ${escapePdfText(options.generatedAt)} | Read-only D365 analytical export) Tj ET`,
  ];
  let y = pageHeight - margin - 70;
  const headerCells: string[] = [];
  let x = margin;
  for (const col of options.columns) {
    headerCells.push(`BT /F2 8 Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${escapePdfText(col.header.slice(0, Math.floor(col.width * scale / 4.5)))}) Tj ET`);
    x += col.width * scale;
  }
  current.push(`0.90 0.92 0.94 rg ${margin} ${y - 5} ${usableWidth} ${rowHeight} re f`);
  current.push(...headerCells);
  y -= rowHeight + 4;
  let onPage = 0;
  for (const row of options.rows) {
    if (onPage >= linesPerPage) {
      pages.push(current);
      current = [`BT /F2 12 Tf ${margin} ${pageHeight - margin - 10} Td (${escapePdfText(options.title)} - continued) Tj ET`];
      y = pageHeight - margin - 48;
      onPage = 0;
      const contHeader: string[] = [];
      let cx = margin;
      for (const col of options.columns) {
        contHeader.push(`BT /F2 8 Tf ${cx.toFixed(1)} ${y.toFixed(1)} Td (${escapePdfText(col.header.slice(0, Math.floor(col.width * scale / 4.5)))}) Tj ET`);
        cx += col.width * scale;
      }
      current.push(`0.90 0.92 0.94 rg ${margin} ${y - 5} ${usableWidth} ${rowHeight} re f`);
      current.push(...contHeader);
      y -= rowHeight + 4;
    }
    if (onPage % 2 === 1) {
      current.push(`0.97 0.98 0.99 rg ${margin} ${y - 5} ${usableWidth} ${rowHeight} re f`);
    }
    let cellX = margin;
    for (const col of options.columns) {
      const text = String(row[col.key] ?? '').slice(0, Math.max(8, Math.floor(col.width * scale / 4.2)));
      current.push(`BT /F1 8 Tf ${cellX.toFixed(1)} ${y.toFixed(1)} Td (${escapePdfText(text)}) Tj ET`);
      cellX += col.width * scale;
    }
    y -= rowHeight;
    onPage += 1;
  }
  if (options.notes?.length) {
    if (onPage + options.notes.length + 2 >= linesPerPage) {
      pages.push(current);
      current = [];
      y = pageHeight - margin - 20;
    }
    y -= 12;
    current.push(`BT /F2 9 Tf ${margin} ${y.toFixed(1)} Td (Methodology and limitations) Tj ET`);
    for (const note of options.notes) {
      y -= 12;
      for (const line of wrapText(note, 120)) {
        current.push(`BT /F1 8 Tf ${margin} ${y.toFixed(1)} Td (${escapePdfText(line)}) Tj ET`);
        y -= 10;
        if (y < margin) break;
      }
    }
  }
  pages.push(current);

  // Fixed object numbering: 1=Catalog, 2=Pages, 3=F1, 4=F2, 5+=content/page pairs.
  const objects: string[] = new Array(4);
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  const addObject = (body: string): number => {
    objects.push(body);
    return objects.length;
  };
  const pageRefs: number[] = [];
  for (let i = 0; i < pages.length; i += 1) {
    const contentId = addObject(`<< /Length ${Buffer.byteLength(pages[i]!.join('\n'), 'latin1')} >>\nstream\n${pages[i]!.join('\n')}\nendstream`);
    pageRefs.push(addObject(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`));
  }
  objects[1] = `<< /Type /Pages /Kids [${pageRefs.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageRefs.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}
