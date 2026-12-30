import type { ReportCycle, ReportFigureKey, ReportLevel } from '@/lib/clusterNotebook/types';
import { atLevel, MEASURE_OF, shown, type Measure, type Shown, type TableId } from './summary';

// A place's growth profile (#18), as the page shows it: the current cycle, and each SRP table as a small table with a
// row per cycle, oldest at the top as SRP reads them. Only choosing and arranging; every figure is cluster-notebook's,
// frozen with its cycle.

/**
 * The tables, in SRP's order, with our concentric circles after them at a nucleus. First, the header facts SRP's growth
 * profile has per cycle: Stage of Development (its "Milestone Passed"), where the level has it (#20).
 */
const GROWTH_TABLES: TableId[] = ['header', 't1', 't2', 't3', 't4', 't5', 'cc'];
const HEADER_KEYS = new Set(['h.milestone']);

/** How many cycles the page shows: SRP's 4 by default, 8, or every one. */
export type CycleRange = '4' | '8' | 'all';
export const CYCLE_RANGES: CycleRange[] = ['4', '8', 'all'];
export const rangeOf = (value: string | string[] | undefined): CycleRange =>
  CYCLE_RANGES.find(r => r === value) ?? '4';

export interface GrowthColumn {
  key: string;
  /** SRP's item ("Book 1", "Children's Classes"). */
  item: string;
  /** Table 2's measure, or a circle's; null elsewhere. */
  measure: Measure | null;
}

export interface GrowthLine { cycle: ReportCycle; values: Record<string, Shown> }

export interface GrowthTable {
  table: TableId;
  /** SRP's title, from cluster-notebook's labels; null for the header facts. */
  title: string | null;
  columns: GrowthColumn[];
  lines: GrowthLine[];
}

/** The cycles with figures, oldest first, stored or not: the last `range` of them, or all. One with none yet isn't a row. */
export function cycleRows(cycles: ReportCycle[], range: CycleRange): ReportCycle[] {
  const rows = cycles.filter(c => c.status !== 'NONE').sort((a, b) => a.start.localeCompare(b.start));
  return range === 'all' ? rows : rows.slice(-Number(range));
}

/**
 * The tables with a column per key cluster-notebook lists at the level, in its order, and a line per cycle. `titles`:
 * SRP's growth profile's own, where it differs from the summary's ("Table 3: Expansion during Cycles of Activities").
 */
export function growthTables(keys: ReportFigureKey[], level: ReportLevel, rows: ReportCycle[], titles: Partial<Record<TableId, string>> = {}): GrowthTable[] {
  return GROWTH_TABLES.flatMap((table): GrowthTable[] => {
    const ofTable = keys.filter(k => k.table === table && atLevel(k, level) && (table !== 'header' || HEADER_KEYS.has(k.key)));
    if (ofTable.length === 0) return [];
    const columns = ofTable.map(k => ({ key: k.key, item: k.label[1] || k.label[0], measure: MEASURE_OF[k.label[2]] ?? null }));
    const lines = rows.map(cycle => {
      const byKey = new Map(cycle.figures.map(f => [f.key, f]));
      const values: Record<string, Shown> = {};
      for (const c of columns) {
        const f = byKey.get(c.key);
        values[c.key] = f ? shown(f, 'ours') : null;
      }
      return { cycle, values };
    });
    return [{ table, title: titles[table] ?? ofTable.find(k => k.label[0])?.label[0] ?? null, columns, lines }];
  });
}

/**
 * The current cycle: the newest that has begun, stored or not (cluster-notebook #803 always lists it, its figures worked
 * out afresh until final). Null for a cluster with none yet.
 */
export const currentCycle = (cycles: ReportCycle[]): ReportCycle | null =>
  cycles.filter(c => c.begun).sort((a, b) => b.start.localeCompare(a.start))[0] ?? null;

/** What a cycle's row says it is: SRP's own frozen figures, final (by hand or by itself), or preliminary. */
export type RowStatus = 'fromSrp' | 'final' | 'finalByItself' | 'preliminary' | 'none';
export function rowStatus(cycle: ReportCycle): RowStatus {
  if (cycle.status === 'NONE') return 'none';
  if (cycle.status === 'PRELIMINARY') return 'preliminary';
  if (cycle.figuresSource === 'SRP_IMPORT') return 'fromSrp';
  return cycle.finalizedAutomatically ? 'finalByItself' : 'final';
}

/**
 * The cycles of the comments list, newest first: of the rows shown, those with a comment, or one the caller may write,
 * or figures the caller may reopen.
 */
export const commentCycles = (rows: ReportCycle[]) =>
  rows.filter(c => c.comment || c.canComment || c.canReopen).sort((a, b) => b.start.localeCompare(a.start));

/** The cycles with a panel of their own: the current one, and any other whose figures aren't final yet (or again). */
export const panelCycles = (cycles: ReportCycle[]) => {
  const current = currentCycle(cycles);
  return cycles.filter(c => c === current || (c.begun && c.status === 'PRELIMINARY'))
    .sort((a, b) => (a === current ? -1 : b === current ? 1 : b.start.localeCompare(a.start)));
};
