import type { ReportFigure, ReportFigureKey, ReportLevel, ReportSummary } from '@/lib/clusterNotebook/types';

// What a place's summary page shows, worked out from cluster-notebook's keys and figures: which rows, in which table,
// and whether SRP's figure differs. Only selecting and comparing; every figure is cluster-notebook's.

export type TableId = 'header' | 't1' | 't2' | 't3' | 't4' | 't5';
export const TABLES: TableId[] = ['header', 't1', 't2', 't3', 't4', 't5'];

/** A figure's value, ours or SRP's, by its kind. Null is "not recorded". */
export type Shown = { kind: 'number'; value: number } | { kind: 'yes'; value: boolean } | { kind: 'text'; value: string } | null;

export interface SummaryRow {
  key: string;
  /** The item, as SRP labels it ("Book 1", "Children's Classes"). */
  item: string;
  /** Table 2's measure: number, attendance or fof; null elsewhere. */
  measure: 'number' | 'attendance' | 'fof' | null;
  ours: Shown;
  srp: Shown;
  /** SRP holds a figure and it isn't ours. */
  differs: boolean;
}

const MEASURE_OF: Record<string, SummaryRow['measure']> = { 'No.': 'number', 'Att.': 'attendance', 'Friends of the Faith': 'fof' };

function shown(f: ReportFigure, side: 'ours' | 'srp'): Shown {
  const [n, y, t] = side === 'ours' ? [f.number, f.yes, f.text] : [f.srpNumber, f.srpYes, f.srpText];
  if (f.kind === 'NUMBER') return n === null ? null : { kind: 'number', value: n };
  if (f.kind === 'YES_NO') return y === null ? null : { kind: 'yes', value: y };
  return t === null ? null : { kind: 'text', value: t };
}

const same = (a: Shown, b: Shown) => (a === null ? b === null : b !== null && a.value === b.value);

/** The rows SRP shows at this level, table by table, in reportFigureKeys' order. */
export function summaryTables({ keys, report }: ReportSummary): { table: TableId; rows: SummaryRow[] }[] {
  const figures = new Map(report.figures.map(f => [f.key, f]));
  const rowsOf = (table: TableId) => keys
    .filter(k => k.table === table && atLevel(k, report.level))
    .flatMap((k): SummaryRow[] => {
      const f = figures.get(k.key);
      if (!f) return [];
      const [ours, srp] = [shown(f, 'ours'), shown(f, 'srp')];
      return [{ key: k.key, item: k.label[1] || k.label[0], measure: MEASURE_OF[k.label[2]] ?? null, ours, srp, differs: srp !== null && !same(ours, srp) }];
    });
  return TABLES.map(table => ({ table, rows: rowsOf(table) })).filter(t => t.rows.length > 0);
}

const atLevel = (k: ReportFigureKey, level: ReportLevel) => k.levels.includes(level);

/** Table 2's rows as a grid: one line per activity, a cell per measure. */
export function activityGrid(rows: SummaryRow[]): { item: string; cells: Partial<Record<'number' | 'attendance' | 'fof', SummaryRow>> }[] {
  const lines = new Map<string, Partial<Record<'number' | 'attendance' | 'fof', SummaryRow>>>();
  for (const r of rows) {
    if (!lines.has(r.item)) lines.set(r.item, {});
    if (r.measure) lines.get(r.item)![r.measure] = r;
  }
  return [...lines].map(([item, cells]) => ({ item, cells }));
}
