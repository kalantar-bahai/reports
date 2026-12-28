import { describe, expect, test } from 'vitest';
import type { ReportFigure, ReportFigureKey, ReportSummary } from '@/lib/clusterNotebook/types';
import { MADE_UP_KEYS } from '@/lib/clusterNotebook/madeUpKeys';
import { activityGrid, summaryTables, TABLE1_PARTS, table1Parts, type SummaryRow } from './summary';

const key = (k: string, table: string, label: string[], levels: ReportFigureKey['levels'], kind: ReportFigureKey['kind'] = 'NUMBER'): ReportFigureKey =>
  ({ key: k, table, label, kind, levels, doc: '' });
const fig = (k: string, kind: ReportFigure['kind'], ours: Partial<ReportFigure>): ReportFigure =>
  ({ key: k, kind, number: null, yes: null, text: null, srpNumber: null, srpYes: null, srpText: null, srpReadAt: null, ...ours });

const summary = (level: 'CLUSTER' | 'LOCALITY'): ReportSummary => ({
  keys: [
    key('t1.book_1', 't1', ['1.', 'Book 1', ''], ['CLUSTER', 'LOCALITY']),
    key('t1.book_2', 't1', ['1.', 'Book 2', ''], ['CLUSTER', 'LOCALITY']),
    key('t3.x', 't3', ['3.', 'Registered', ''], ['CLUSTER']),
    key('t2.cc.number', 't2', ['2.', "Children's Classes", 'No.'], ['CLUSTER', 'LOCALITY']),
    key('t2.cc.fof', 't2', ['2.', "Children's Classes", 'Friends of the Faith'], ['CLUSTER', 'LOCALITY']),
    key('t5.has_feast', 't5', ['5.', 'Has 19 Day Feast', ''], ['LOCALITY'], 'YES_NO'),
  ],
  report: {
    placeId: 'made-up-p', name: 'P', level, nucleusType: null, path: ['P'], places: [], children: [], start: '2026-09-28', end: '2026-12-27', computedAt: '2026-12-27T00:00:00Z',
    auxiliaryBoardMembers: [],
    figures: [
      fig('t1.book_1', 'NUMBER', { number: 4, srpNumber: 4 }),
      fig('t1.book_2', 'NUMBER', { number: null, srpNumber: 3 }),
      fig('t3.x', 'NUMBER', { number: 1 }),
      fig('t2.cc.number', 'NUMBER', { number: 2, srpNumber: 5 }),
      fig('t2.cc.fof', 'NUMBER', { number: 0 }),
      fig('t5.has_feast', 'YES_NO', { yes: true, srpYes: false }),
    ],
  },
});

describe('summaryTables', () => {
  test("only the rows SRP shows at the place's level, in key order", () => {
    expect(summaryTables(summary('LOCALITY')).map(t => [t.table, t.rows.map(r => r.key)])).toEqual([
      ['t1', ['t1.book_1', 't1.book_2']], ['t2', ['t2.cc.number', 't2.cc.fof']], ['t5', ['t5.has_feast']],
    ]);
    expect(summaryTables(summary('CLUSTER')).map(t => t.table)).toEqual(['t1', 't2', 't3']);
  });

  test('SRP differs where it holds a figure that is not ours; not recorded stays null, and 0 stays 0', () => {
    const rows = summaryTables(summary('LOCALITY')).flatMap(t => t.rows);
    const row = (k: string) => rows.find(r => r.key === k)!;
    expect(row('t1.book_1').differs).toBe(false);
    expect(row('t1.book_2')).toMatchObject({ ours: null, srp: { kind: 'number', value: 3 }, differs: true });
    expect(row('t2.cc.fof')).toMatchObject({ ours: { kind: 'number', value: 0 }, srp: null, differs: false });
    expect(row('t5.has_feast')).toMatchObject({ ours: { kind: 'yes', value: true }, differs: true });
  });

  test("Table 2 as a grid: an activity's measures on one line", () => {
    const t2 = summaryTables(summary('LOCALITY')).find(t => t.table === 't2')!.rows;
    const [line] = activityGrid(t2);
    expect(line.item).toBe("Children's Classes");
    expect(Object.keys(line.cells)).toEqual(['number', 'fof']);
  });
});

describe('Table 1 in parts, as SRP', () => {
  const t1 = MADE_UP_KEYS.filter(k => k.table === 't1').map(k => k.key);
  const row = (key: string): SummaryRow => ({ key, item: key, measure: null, ours: null, srp: null, differs: false });

  test('every Table 1 key is in exactly one part', () => {
    const named = TABLE1_PARTS.flatMap(p => p.keys as readonly string[]);
    expect(new Set(named).size).toBe(named.length);
    expect([...named].sort()).toEqual([...t1].sort());
  });

  test("the parts hold SRP's courses: 1a the sequence, 1b and 1c by unit, 1d the branch courses", () => {
    const parts = Object.fromEntries(table1Parts(t1.map(row)).map(p => [p.id, p.rows.map(r => r.key)]));
    expect(Object.keys(parts)).toEqual(['1a', '1b', '1c', '1d']);
    expect(parts['1a']).toEqual(['t1.book_1', 't1.book_2', 't1.book_3_g1', 't1.book_4', 't1.book_5', 't1.book_6', 't1.book_7']);
    expect(parts['1b']).toHaveLength(9);
    expect(parts['1c']).toHaveLength(12);
    expect(parts['1d']).toEqual(['t1.book_3_g2', 't1.book_3_g3', 't1.book_3_g4', 't1.book_3_g5', 't1.book_5_br1',
      't1.book_5_br2', 't1.book_5_br3', 't1.book_7_br1', 't1.book_7_br2']);
  });

  test("a key no part names is kept, in 'other'; an empty part is left out", () => {
    const parts = table1Parts([row('t1.book_1'), row('t1.book_15_u1')]);
    expect(parts.map(p => [p.id, p.rows.map(r => r.key)])).toEqual([['1a', ['t1.book_1']], ['other', ['t1.book_15_u1']]]);
  });
});

describe('table titles', () => {
  test("SRP's, from cluster-notebook's labels (the first header row)", () => {
    const titles = Object.fromEntries(summaryTables(summary('CLUSTER')).map(t => [t.table, t.title]));
    expect(titles).toEqual({ t1: '1.', t2: '2.', t3: '3.' });
  });
});
