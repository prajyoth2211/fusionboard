/** Options for CSV export. */
export interface CsvExportOptions {
  /** Column delimiter. Default: ',' */
  delimiter?: string;
  /** Whether to include a header row. Default: true */
  includeHeaders?: boolean;
  /** Subset of columns to export. Default: all keys from first row. */
  columns?: string[];
  /** If set, triggers a browser download with this filename. */
  filename?: string;
}

/** Options for streaming CSV export of large datasets. */
export interface StreamingCsvOptions extends CsvExportOptions {
  /** Number of rows per chunk. Default: 5000. */
  chunkSize?: number;
  /** Callback invoked with progress (0-1) during chunked generation. */
  onProgress?: (progress: number) => void;
}

/** Configuration for PDF dashboard export. */
export interface PdfExportConfig {
  /** DOM elements to render into the PDF. */
  elements: HTMLElement[];
  /** Output filename. Default: 'dashboard.pdf' */
  filename?: string;
  /** Title printed at the top of the first page. */
  title?: string;
  /** Page orientation. Default: 'landscape' */
  orientation?: 'portrait' | 'landscape';
  /** Page margin in mm. Default: 10 */
  margin?: number;
}

/** Column definition for XLSX export. */
export interface XlsxColumn {
  /** Key in the data objects. */
  field: string;
  /** Display header. Defaults to field name. */
  header?: string;
  /** Column width in characters. */
  width?: number;
  /** Format type hint — 'date' formats as ISO date, 'number' as numeric cell. */
  type?: 'string' | 'number' | 'date';
}

/** Options for XLSX export. */
export interface XlsxExportOptions {
  /** Sheet name. Default: 'Sheet1' */
  sheetName?: string;
  /** Column definitions. If omitted, derives from data keys. */
  columns?: XlsxColumn[];
  /** Filename for browser download. */
  filename?: string;
  /** Date format string for date-typed columns. Default: 'yyyy-mm-dd' */
  dateFormat?: string;
}

function escapeCsvField(field: string, delimiter: string): string {
  const needsQuoting = field.includes(delimiter) || field.includes('"') || field.includes('\n');
  if (needsQuoting) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

/**
 * Export an array of objects to a CSV string.
 * If `filename` is provided, triggers a browser download.
 *
 * @example
 * const csv = exportToCsv(data, { columns: ['name', 'age'], filename: 'users.csv' });
 */
export function exportToCsv<T extends object>(
  data: T[],
  options: CsvExportOptions = {},
): string {
  const { delimiter = ',', includeHeaders = true, columns } = options;

  if (data.length === 0) return '';

  const firstRow = data[0] as Record<string, unknown>;
  const cols = columns ?? Object.keys(firstRow);
  const rows: string[] = [];

  if (includeHeaders) {
    rows.push(cols.map((c) => escapeCsvField(c, delimiter)).join(delimiter));
  }

  for (const row of data) {
    const record = row as Record<string, unknown>;
    const values = cols.map((col) => {
      const val = record[col];
      return escapeCsvField(val === null || val === undefined ? '' : String(val), delimiter);
    });
    rows.push(values.join(delimiter));
  }

  const csv = rows.join('\n');

  if (options.filename) {
    downloadBlob(csv, options.filename, 'text/csv;charset=utf-8;');
  }

  return csv;
}

/**
 * Export large datasets to CSV using chunked processing.
 * Avoids freezing the main thread for 10k+ rows by yielding between chunks.
 *
 * @example
 * const csv = await exportToCsvStreaming(largeDataset, {
 *   chunkSize: 10000,
 *   onProgress: (p) => setProgress(p),
 *   filename: 'big-report.csv',
 * });
 */
export async function exportToCsvStreaming<T extends object>(
  data: T[],
  options: StreamingCsvOptions = {},
): Promise<string> {
  const { delimiter = ',', includeHeaders = true, columns, chunkSize = 5000, onProgress } = options;

  if (data.length === 0) return '';

  const firstRow = data[0] as Record<string, unknown>;
  const cols = columns ?? Object.keys(firstRow);
  const parts: string[] = [];

  if (includeHeaders) {
    parts.push(cols.map((c) => escapeCsvField(c, delimiter)).join(delimiter));
  }

  const total = data.length;
  for (let i = 0; i < total; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);
    for (const row of chunk) {
      const record = row as Record<string, unknown>;
      const values = cols.map((col) => {
        const val = record[col];
        return escapeCsvField(val === null || val === undefined ? '' : String(val), delimiter);
      });
      parts.push(values.join(delimiter));
    }

    onProgress?.(Math.min((i + chunkSize) / total, 1));

    // Yield to the event loop between chunks to avoid blocking
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  const csv = parts.join('\n');

  if (options.filename) {
    downloadBlob(csv, options.filename, 'text/csv;charset=utf-8;');
  }

  return csv;
}

/**
 * Export data to a formatted JSON string.
 * If `filename` is provided, triggers a browser download.
 */
export function exportToJson(data: unknown, filename?: string): string {
  const json = JSON.stringify(data, null, 2);

  if (filename) {
    downloadBlob(json, filename, 'application/json');
  }

  return json;
}

const isBrowserEnv = typeof window !== 'undefined' && typeof document !== 'undefined';

/**
 * Export a DOM element to a PNG data URL using html2canvas.
 * If `filename` is provided, triggers a browser download.
 * Throws in non-browser environments (Node/SSR).
 */
export async function exportToPng(element: HTMLElement, filename?: string): Promise<string> {
  if (!isBrowserEnv) {
    throw new Error('exportToPng requires a browser environment (html2canvas needs DOM)');
  }
  const html2canvas = (await import('html2canvas')).default;
  const canvas = await html2canvas(element);
  const dataUrl = canvas.toDataURL('image/png');

  if (filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  }

  return dataUrl;
}

/**
 * Export multiple DOM elements into a multi-page PDF.
 * Each element is rendered as an image and placed onto successive pages.
 * Throws in non-browser environments (Node/SSR).
 */
export async function exportDashboardToPdf(config: PdfExportConfig): Promise<void> {
  if (!isBrowserEnv) {
    throw new Error('exportDashboardToPdf requires a browser environment (html2canvas needs DOM)');
  }
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const {
    elements,
    filename = 'dashboard.pdf',
    title,
    orientation = 'landscape',
    margin = 10,
  } = config;

  const pdf = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;

  if (title) {
    pdf.setFontSize(16);
    pdf.text(title, margin, margin + 8);
  }

  let yOffset = title ? margin + 16 : margin;

  for (let i = 0; i < elements.length; i++) {
    const canvas = await html2canvas(elements[i]);
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    if (yOffset + imgHeight > pageHeight - margin && i > 0) {
      pdf.addPage();
      yOffset = margin;
    }

    pdf.addImage(imgData, 'PNG', margin, yOffset, imgWidth, imgHeight);
    yOffset += imgHeight + margin;
  }

  pdf.save(filename);
}

/**
 * Export data to XLSX (Excel) format.
 * Uses a lightweight in-memory spreadsheet builder — no external xlsx dependency required.
 *
 * @example
 * exportToXlsx(data, { sheetName: 'Sales', filename: 'report.xlsx' });
 */
export function exportToXlsx<T extends object>(
  data: T[],
  options: XlsxExportOptions = {},
): Blob {
  const { sheetName = 'Sheet1', columns, filename } = options;

  if (data.length === 0) {
    const blob = new Blob([], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if (filename) downloadBlobRaw(blob, filename);
    return blob;
  }

  const firstRow = data[0] as Record<string, unknown>;
  const cols: XlsxColumn[] = columns ?? Object.keys(firstRow).map((k) => ({ field: k, header: k }));
  const headers = cols.map((c) => c.header ?? c.field);
  const rows = data.map((row) =>
    cols.map((c, colIdx) => {
      const record = row as Record<string, unknown>;
      const val = record[c.field];
      if (val === null || val === undefined) return '';
      if (cols[colIdx]?.type === 'date') {
        if (val instanceof Date) return val.toISOString().slice(0, 10);
        if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) return val.slice(0, 10);
      }
      return val;
    }),
  );

  const worksheetXml = buildWorksheetXml(headers, rows, cols);
  const blob = buildXlsxBlob(sheetName, worksheetXml);

  if (filename) {
    downloadBlobRaw(blob, filename);
  }

  return blob;
}

function buildWorksheetXml(headers: string[], rows: unknown[][], cols: XlsxColumn[]): string {
  let xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  xml += '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';

  // Column widths
  const hasWidths = cols.some((c) => c.width);
  if (hasWidths) {
    xml += '<cols>';
    cols.forEach((c, i) => {
      const w = c.width ?? 12;
      xml += `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`;
    });
    xml += '</cols>';
  }

  xml += '<sheetData>';

  // Header row
  xml += '<row>';
  for (const h of headers) {
    xml += `<c t="inlineStr"><is><t>${escapeXml(String(h))}</t></is></c>`;
  }
  xml += '</row>';

  // Data rows
  for (const row of rows) {
    xml += '<row>';
    for (let i = 0; i < row.length; i++) {
      const cell = row[i];
      const colType = cols[i]?.type;
      if (typeof cell === 'number' || colType === 'number') {
        xml += `<c><v>${Number(cell)}</v></c>`;
      } else {
        xml += `<c t="inlineStr"><is><t>${escapeXml(String(cell))}</t></is></c>`;
      }
    }
    xml += '</row>';
  }

  xml += '</sheetData></worksheet>';
  return xml;
}

function buildXlsxBlob(sheetName: string, worksheetXml: string): Blob {
  // XLSX is a ZIP of XML files. We build the minimal set required.
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>';

  const rels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '</Relationships>';

  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    `<sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/>` +
    '</sheets></workbook>';

  // Use JSZip-like manual ZIP construction with the Compression API is complex,
  // so we use an uncompressed ZIP (store method) for simplicity and zero deps.
  const files: Array<{ path: string; content: string }> = [
    { path: '[Content_Types].xml', content: contentTypes },
    { path: '_rels/.rels', content: rels },
    { path: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { path: 'xl/workbook.xml', content: workbook },
    { path: 'xl/worksheets/sheet1.xml', content: worksheetXml },
  ];

  return createZipBlob(files);
}

function createZipBlob(files: Array<{ path: string; content: string }>): Blob {
  const encoder = new TextEncoder();
  const centralDirectory: Uint8Array[] = [];
  const fileEntries: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path);
    const contentBytes = encoder.encode(file.content);

    // Local file header
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const view = new DataView(localHeader.buffer);
    view.setUint32(0, 0x04034b50, true);  // signature
    view.setUint16(4, 20, true);           // version needed
    view.setUint16(6, 0, true);            // flags
    view.setUint16(8, 0, true);            // compression (store)
    view.setUint16(10, 0, true);           // mod time
    view.setUint16(12, 0, true);           // mod date
    view.setUint32(14, crc32(contentBytes), true);
    view.setUint32(18, contentBytes.length, true); // compressed
    view.setUint32(22, contentBytes.length, true); // uncompressed
    view.setUint16(26, nameBytes.length, true);
    view.setUint16(28, 0, true);           // extra field length
    localHeader.set(nameBytes, 30);

    fileEntries.push(localHeader);
    fileEntries.push(contentBytes);

    // Central directory entry
    const cdEntry = new Uint8Array(46 + nameBytes.length);
    const cdView = new DataView(cdEntry.buffer);
    cdView.setUint32(0, 0x02014b50, true);  // signature
    cdView.setUint16(4, 20, true);           // version made by
    cdView.setUint16(6, 20, true);           // version needed
    cdView.setUint16(8, 0, true);            // flags
    cdView.setUint16(10, 0, true);           // compression
    cdView.setUint16(12, 0, true);           // mod time
    cdView.setUint16(14, 0, true);           // mod date
    cdView.setUint32(16, crc32(contentBytes), true);
    cdView.setUint32(20, contentBytes.length, true);
    cdView.setUint32(24, contentBytes.length, true);
    cdView.setUint16(28, nameBytes.length, true);
    cdView.setUint16(30, 0, true);           // extra field length
    cdView.setUint16(32, 0, true);           // comment length
    cdView.setUint16(34, 0, true);           // disk number
    cdView.setUint16(36, 0, true);           // internal attrs
    cdView.setUint32(38, 0, true);           // external attrs
    cdView.setUint32(42, offset, true);      // offset of local header
    cdEntry.set(nameBytes, 46);

    centralDirectory.push(cdEntry);
    offset += localHeader.length + contentBytes.length;
  }

  const cdSize = centralDirectory.reduce((sum, e) => sum + e.length, 0);
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, cdSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  return new Blob(
    [...fileEntries, ...centralDirectory, eocd],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  );
}

function crc32(data: Uint8Array): number {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  downloadBlobRaw(blob, filename);
}

function downloadBlobRaw(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
