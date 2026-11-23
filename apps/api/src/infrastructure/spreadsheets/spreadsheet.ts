import ExcelJS from "exceljs";

export type SpreadsheetCell = string | number | boolean | Date | null;

function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 16)),
    );
}

function stripMarkup(value: string): string {
  return decodeHtml(value.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "")).trim();
}

/** Parse Tekla's HTML-compatible .xls export without executing workbook content. */
export function parseHtmlTableRecords(content: string): string[][] {
  const rows: string[][] = [];
  for (const rowMatch of content.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const row = [
      ...rowMatch[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi),
    ].map((cell) => stripMarkup(cell[1]));
    if (row.length > 0) rows.push(row);
  }
  return rows;
}

function cellValue(value: ExcelJS.CellValue): SpreadsheetCell {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object") {
    if ("result" in value && value.result !== undefined) {
      return cellValue(value.result as ExcelJS.CellValue);
    }
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("");
    }
    return String(value);
  }
  return value;
}

/** Read the first worksheet from an .xlsx workbook with bounded, plain cell values. */
export async function readXlsxRows(buffer: Buffer): Promise<SpreadsheetCell[][]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as never);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];
  const rows: SpreadsheetCell[][] = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const values = Array.isArray(row.values) ? row.values.slice(1) : [];
    rows[row.number - 1] = values.map((value) => cellValue(value as ExcelJS.CellValue));
  });
  return rows.filter((row): row is SpreadsheetCell[] => Array.isArray(row));
}

export async function writeXlsxWorkbook(
  rows: readonly (readonly SpreadsheetCell[])[],
  sheetName: string,
  configure?: (worksheet: ExcelJS.Worksheet) => void,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);
  for (const row of rows) worksheet.addRow([...row]);
  configure?.(worksheet);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
