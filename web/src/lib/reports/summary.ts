import type { ReportFigure, ReportFigureKey, ReportLevel, ReportSummary } from '@/lib/clusterNotebook/types';

// What a place's summary page shows, worked out from cluster-notebook's keys and figures: which rows, in which table,
// and whether SRP's figure differs. Only selecting and comparing; every figure is cluster-notebook's.

/** SRP's tables, and `cc`, our concentric circles at a nucleus (cluster-notebook #738). */
export type TableId = 'header' | 't1' | 't2' | 't3' | 't4' | 't5' | 'cc';
export const TABLES: TableId[] = ['header', 't1', 't2', 't3', 't4', 't5', 'cc'];

/**
 * Header texts SRP is the only source of: cluster-notebook never holds its own, so it gives SRP's (srpText, #727). They
 * name where a place is, not a figure: shown, and exported, as the value, never compared.
 */
export const SRP_ONLY_TEXTS = new Set(['h.region', 'h.national_community']);

/** A figure's value, ours or SRP's, by its kind. Null is "not recorded". */
export type Shown = { kind: 'number'; value: number } | { kind: 'yes'; value: boolean } | { kind: 'text'; value: string } | null;

export interface SummaryRow {
  key: string;
  /** The item, as SRP labels it ("Book 1", "Children's Classes"). */
  item: string;
  /** Table 2's measure (number, attendance, fof) or a circle's (estimate, named); null elsewhere. */
  measure: Measure | null;
  ours: Shown;
  srp: Shown;
  /** SRP holds a figure and it isn't ours. */
  differs: boolean;
}

export type Measure = 'number' | 'attendance' | 'fof' | 'estimate' | 'named';
export const MEASURE_OF: Record<string, Measure> = {
  'No.': 'number', 'Att.': 'attendance', 'Friends of the Faith': 'fof', Estimate: 'estimate', Named: 'named',
};

export function shown(f: ReportFigure, side: 'ours' | 'srp'): Shown {
  const [n, y, t] = side === 'ours' ? [f.number, f.yes, f.text] : [f.srpNumber, f.srpYes, f.srpText];
  if (f.kind === 'NUMBER') return n === null ? null : { kind: 'number', value: n };
  if (f.kind === 'YES_NO') return y === null ? null : { kind: 'yes', value: y };
  return t === null ? null : { kind: 'text', value: t };
}

const same = (a: Shown, b: Shown) => (a === null ? b === null : b !== null && a.value === b.value);

export interface SummaryTable {
  table: TableId;
  /** SRP's title for the table, from cluster-notebook's labels ("Table 2: Core Activities"); null for the header. */
  title: string | null;
  rows: SummaryRow[];
}

/** The rows SRP shows at this level, table by table, in reportFigureKeys' order. */
export function summaryTables({ keys, report }: ReportSummary): SummaryTable[] {
  const figures = new Map(report.figures.map(f => [f.key, f]));
  const rowsOf = (table: TableId) => keys
    .filter(k => k.table === table && atLevel(k, report.level))
    .flatMap((k): SummaryRow[] => {
      const f = figures.get(k.key);
      if (!f) return [];
      // SRP's text is the value itself where only SRP holds one.
      const [ours, srp] = SRP_ONLY_TEXTS.has(k.key) ? [shown(f, 'srp'), null] : [shown(f, 'ours'), shown(f, 'srp')];
      return [{ key: k.key, item: k.label[1] || k.label[0], measure: MEASURE_OF[k.label[2]] ?? null, ours, srp, differs: srp !== null && !same(ours, srp) }];
    });
  const titleOf = (table: TableId) => keys.find(k => k.table === table && k.label[0])?.label[0] ?? null;
  return TABLES.map(table => ({ table, title: titleOf(table), rows: rowsOf(table) })).filter(t => t.rows.length > 0);
}

// Table 1 in SRP's four parts (its report's Tables 1a-1d): the core sequence, Books 8-10 and 11-14 by unit, and the
// branch courses. By key, in SRP's order within each part.
const units = (books: number[]) => books.flatMap(b => [1, 2, 3].map(u => `t1.book_${b}_u${u}`));
export const TABLE1_PARTS = [
  { id: '1a', keys: ['t1.book_1', 't1.book_2', 't1.book_3_g1', 't1.book_4', 't1.book_5', 't1.book_6', 't1.book_7'] },
  { id: '1b', keys: units([8, 9, 10]) },
  { id: '1c', keys: units([11, 12, 13, 14]) },
  { id: '1d', keys: ['t1.book_3_g2', 't1.book_3_g3', 't1.book_3_g4', 't1.book_3_g5', 't1.book_5_br1', 't1.book_5_br2',
    't1.book_5_br3', 't1.book_7_br1', 't1.book_7_br2'] },
] as const;
export type Table1PartId = (typeof TABLE1_PARTS)[number]['id'] | 'other';

/** Table 1's rows by part. A key cluster-notebook adds that no part names goes in 'other', so nothing is dropped. */
export function table1Parts<T extends { key: string }>(rows: T[]): { id: Table1PartId; rows: T[] }[] {
  const byKey = new Map(rows.map(r => [r.key, r]));
  const parts: { id: Table1PartId; rows: T[] }[] = TABLE1_PARTS.map(p => ({
    id: p.id, rows: p.keys.flatMap(k => byKey.get(k) ?? []),
  }));
  const named = new Set<string>(TABLE1_PARTS.flatMap(p => p.keys));
  parts.push({ id: 'other', rows: rows.filter(r => !named.has(r.key)) });
  return parts.filter(p => p.rows.length > 0);
}

export const atLevel = (k: ReportFigureKey, level: ReportLevel) => k.levels.includes(level);

/** Rows as a grid: one line per item (an activity, a circle), a cell per measure. */
export function activityGrid(rows: SummaryRow[]): { item: string; cells: Partial<Record<Measure, SummaryRow>> }[] {
  const lines = new Map<string, Partial<Record<Measure, SummaryRow>>>();
  for (const r of rows) {
    if (!lines.has(r.item)) lines.set(r.item, {});
    if (r.measure) lines.get(r.item)![r.measure] = r;
  }
  return [...lines].map(([item, cells]) => ({ item, cells }));
}
