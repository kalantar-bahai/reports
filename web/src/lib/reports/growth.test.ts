import { describe, expect, test } from 'vitest';
import { MADE_UP_KEYS } from '@/lib/clusterNotebook/madeUpKeys';
import type { ReportCycle } from '@/lib/clusterNotebook/types';
import { commentCycles, currentCycle, cycleRows, growthTables, panelCycles, rangeOf, rowStatus } from './growth';

// Made-up cycles, newest first as cluster-notebook gives them: the begun one on top, not stored yet (#803).
function cycle(start: string, over: Partial<ReportCycle> = {}): ReportCycle {
  return {
    id: `made-up-cycle-${start}`, clusterId: 'made-up-cluster', placeId: 'made-up-place', start, end: `${start.slice(0, 8)}28`,
    source: 'HERE', begun: true, ended: true, finalByItselfOn: null, status: 'FINAL', figuresSource: 'COMPUTED',
    computedAt: null, finalizedAt: null, finalizedAutomatically: false, reopenedAt: null, reopenReason: null,
    figures: [{ key: 't1.book_1', kind: 'NUMBER', number: Number(start.slice(5, 7)), yes: null, text: null, srpNumber: null, srpYes: null, srpText: null, srpReadAt: null }],
    comment: null, commentUpdatedAt: null, canFinalize: false, canReopen: false, canComment: false, canEditDates: false,
    ...over,
  };
}
const CYCLES = [
  cycle('2026-11-01', { id: null, source: null, status: 'PRELIMINARY', ended: false, canComment: true, comment: 'Made-up draft' }),
  cycle('2026-08-01', { status: 'PRELIMINARY', reopenedAt: '2026-12-02T10:00:00Z', canFinalize: true }),
  ...['2026-05-01', '2026-02-01', '2025-11-01', '2025-08-01', '2025-05-01', '2025-02-01', '2024-11-01', '2024-08-01']
    .map((s, i) => cycle(s, i >= 2 ? { source: 'SRP_IMPORT', figuresSource: 'SRP_IMPORT' } : { finalizedAutomatically: i === 1 })),
  cycle('2024-05-01', { status: 'NONE', figures: [], source: 'SRP_IMPORT', figuresSource: null }),
];

describe('the cycles shown', () => {
  test('the last 4 with figures by default, oldest at the top; 8; or all. the current one whether stored or not; never one with none', () => {
    expect(rangeOf(undefined)).toBe('4');
    expect(rangeOf('8')).toBe('8');
    expect(rangeOf('nonsense')).toBe('4');
    expect(cycleRows(CYCLES, '4').map(c => c.start)).toEqual(['2026-02-01', '2026-05-01', '2026-08-01', '2026-11-01']);
    expect(cycleRows(CYCLES, '8')).toHaveLength(8);
    expect(cycleRows(CYCLES, 'all').map(c => c.start)[0]).toBe('2024-08-01');
    expect(cycleRows(CYCLES, 'all')).toHaveLength(10);
    expect(cycleRows(CYCLES, '4').at(-1)?.id).toBeNull();
  });

  test('the current cycle: the newest begun, stored or not; never one not begun', () => {
    expect(currentCycle(CYCLES)).toMatchObject({ start: '2026-11-01', id: null });
    const notBegun = cycle('2027-02-01', { id: null, begun: false, ended: false, status: 'NONE', figures: [] });
    expect(currentCycle([notBegun, ...CYCLES])?.start).toBe('2026-11-01');
    expect(currentCycle([...CYCLES].reverse())?.start).toBe('2026-11-01');
    expect(currentCycle([notBegun])).toBeNull();
    expect(currentCycle([])).toBeNull();
  });

  test('a panel for the current cycle and any other not final', () => {
    expect(panelCycles(CYCLES).map(c => c.start)).toEqual(['2026-11-01', '2026-08-01']);
  });

  test("each row's status", () => {
    const at = (s: string) => rowStatus(CYCLES.find(c => c.start === s)!);
    expect(['2026-11-01', '2026-05-01', '2026-02-01', '2025-11-01', '2024-05-01'].map(at))
      .toEqual(['preliminary', 'final', 'finalByItself', 'fromSrp', 'none']);
  });

  test('comments: newest first, those with one or that the caller may write or reopen', () => {
    const rows = cycleRows(CYCLES, '4');
    expect(commentCycles(rows).map(c => c.start)).toEqual(['2026-11-01']);
    expect(commentCycles(rows.map(c => ({ ...c, canReopen: c.status === 'FINAL' }))).map(c => c.start))
      .toEqual(['2026-11-01', '2026-05-01', '2026-02-01']);
  });
});

describe('the tables', () => {
  test("a column per key at the level, a line per cycle; SRP's growth profile titles where given", () => {
    const rows = cycleRows(CYCLES, '4');
    const cluster = growthTables(MADE_UP_KEYS, 'CLUSTER', rows, { t3: 'Table 3: Expansion during Cycles of Activities' });
    expect(cluster.map(t => t.table)).toEqual(['header', 't1', 't2', 't3', 't4', 't5']);
    // Of the header facts, only Stage of Development, which SRP's growth profile has per cycle; no title of SRP's.
    expect(cluster[0]).toMatchObject({ title: null, columns: [{ key: 'h.milestone', item: 'Stage of Development', measure: null }] });
    expect(cluster.find(t => t.table === 't3')?.title).toBe('Table 3: Expansion during Cycles of Activities');
    const t1 = cluster[1];
    expect(t1.lines.map(l => l.values['t1.book_1'])).toEqual([2, 5, 8, 11].map(value => ({ kind: 'number', value })));
    // A key the cycle didn't freeze is not recorded, never 0.
    expect(t1.lines[0].values['t1.book_2']).toBeNull();
    expect(growthTables(MADE_UP_KEYS, 'NUCLEUS', rows).map(t => t.table)).toEqual(['t1', 't2', 't4', 'cc']);
    expect(growthTables(MADE_UP_KEYS, 'LOCALITY', rows).map(t => t.table)).toEqual(['t1', 't2', 't4', 't5']);
    const t2 = cluster[2];
    expect(t2.columns.slice(0, 3).map(c => [c.item, c.measure])).toEqual([
      ['Devotional Meetings', 'number'], ['Devotional Meetings', 'attendance'], ['Devotional Meetings', 'fof'],
    ]);
  });
});
