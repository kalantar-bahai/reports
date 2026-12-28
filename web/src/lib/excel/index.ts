import 'server-only';
import writeXlsxFile, { type Cell, type Row } from 'write-excel-file/node';

// Spreadsheets in the shape of SRP's exports: header rows with merged cells, then one row per line of figures.
// Only formatting happens here; every figure comes from cluster-notebook.

/** One header cell: its text, and how many columns and rows it covers (1 each by default). */
export interface HeaderCell { text: string; cols?: number; rows?: number }

/** A Date is written as a date cell (yyyy-mm-dd), not as text. */
export type Value = string | number | Date | null;

export interface SheetSpec {
  name: string;
  /** Header rows, top to bottom. A cell covered by a merge from above or the left is skipped, as in HTML tables. */
  header: HeaderCell[][];
  rows: Value[][];
  /** Keep the header rows in view when scrolling. SRP's exports don't, so theirs leave it off. */
  freezeHeader?: boolean;
}

/** Places the header cells on a grid: their top-left row and column (1-based). */
export function layOut(header: HeaderCell[][]): { row: number; col: number; cell: HeaderCell }[] {
  const taken = new Set<string>();
  const placed: { row: number; col: number; cell: HeaderCell }[] = [];
  header.forEach((cells, r) => {
    let col = 1;
    for (const cell of cells) {
      while (taken.has(`${r + 1}:${col}`)) col++;
      const [rows, cols] = [cell.rows ?? 1, cell.cols ?? 1];
      for (let dr = 0; dr < rows; dr++) for (let dc = 0; dc < cols; dc++) taken.add(`${r + 1 + dr}:${col + dc}`);
      placed.push({ row: r + 1, col, cell });
      col += cols;
    }
  });
  return placed;
}

/** The header as write-excel-file rows: each cell at its place, the cells a merge covers left null. */
function headerRows(header: HeaderCell[][]): Row[] {
  const placed = layOut(header);
  const width = Math.max(0, ...placed.map(p => p.col + (p.cell.cols ?? 1) - 1));
  const grid: Cell[][] = header.map(() => Array<Cell>(width).fill(null));
  for (const { row, col, cell } of placed) {
    grid[row - 1][col - 1] = {
      value: cell.text, columnSpan: cell.cols, rowSpan: cell.rows,
      fontWeight: 'bold', align: 'center', alignVertical: 'center', wrap: true,
    };
  }
  return grid;
}

function cellOf(value: Value): Cell {
  if (value === null) return null;
  return value instanceof Date ? { value, type: Date, format: 'yyyy-mm-dd' } : { value };
}

/** The workbook as .xlsx bytes. */
export async function writeWorkbook(sheets: SheetSpec[]): Promise<Buffer> {
  return writeXlsxFile(sheets.map(spec => ({
    sheet: spec.name,
    data: [...headerRows(spec.header), ...spec.rows.map(values => values.map(cellOf))],
    ...(spec.freezeHeader ? { stickyRowsCount: spec.header.length } : {}),
  }))).toBuffer();
}
