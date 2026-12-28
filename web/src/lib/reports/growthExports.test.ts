import { describe, expect, test } from 'vitest';
import { writeWorkbook } from '@/lib/excel';
import { readBack } from '@/lib/excel/readBack';
import { MADE_UP_KEYS } from '@/lib/clusterNotebook/madeUpKeys';
import type { ReportCycle, ReportFigure, ReportFigures } from '@/lib/clusterNotebook/types';
import {
  CLUSTER_GROWTH, FOCUS_NEIGHBOURHOOD_GROWTH, LOCALITY_GROWTH, NUCLEUS_GROWTH, columns, growthSheets, growthSpecFor,
  growthTitles, statusText, type ExportSpec,
} from './exports';
// SRP's sample exports' headers and merges (owner, 2026-12-27), no data.
import SRP from './srpHeaders.fixture.json';

const letters = (n: number): string => (n > 26 ? letters(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
const serial = (date: string) => (Date.parse(`${date}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000;

// Made-up figures: a cycle's are its own numbers; the place's report holds Region and National Community (SRP's text).
const figure = (key: string, kind: ReportFigure['kind'], over: Partial<ReportFigure> = {}): ReportFigure =>
  ({ key, kind, number: null, yes: null, text: null, srpNumber: null, srpYes: null, srpText: null, srpReadAt: null, ...over });
const place: ReportFigures = {
  placeId: 'made-up-cluster', name: 'Made-up Cluster', level: 'CLUSTER', nucleusType: null, path: ['Made-up Cluster'],
  places: [{ id: 'made-up-cluster', name: 'Made-up Cluster', level: 'CLUSTER', nucleusType: null }], children: [],
  start: '2026-09-28', end: '2026-12-27', computedAt: '2026-12-27T14:05:00Z', auxiliaryBoardMembers: [],
  figures: [figure('h.region', 'TEXT', { srpText: 'Made-up Region' }), figure('h.national_community', 'TEXT', { srpText: 'Made-up Nation' })],
};
function cycle(start: string, end: string, n: number, over: Partial<ReportCycle> = {}): ReportCycle {
  return {
    id: `made-up-cycle-${start}`, clusterId: 'made-up-cluster', placeId: 'made-up-cluster', start, end, source: 'HERE', isNext: false,
    ended: true, finalByItselfOn: null, status: 'FINAL', figuresSource: 'COMPUTED', computedAt: null, finalizedAt: null,
    finalizedAutomatically: false, reopenedAt: null, reopenReason: null, comment: null, commentUpdatedAt: null,
    canRefresh: false, canFinalize: false, canReopen: false, canComment: false, canEditDates: false,
    figures: MADE_UP_KEYS.map((k, i) => figure(k.key, k.kind, {
      number: k.kind === 'NUMBER' ? n * 100 + i : null, yes: k.kind === 'YES_NO' ? true : null,
      text: k.kind === 'TEXT' ? `Made-up ${k.key}` : null, srpNumber: 999,
    })),
    ...over,
  };
}
// Newest first, as cluster-notebook gives them: the next one (no figures), the current, a final one, one SRP imported.
const CYCLES = [
  cycle('2027-02-01', '2027-04-30', 0, { id: null, isNext: true, status: 'NONE', figures: [] }),
  cycle('2026-11-01', '2027-01-31', 3, { status: 'PRELIMINARY', ended: false }),
  cycle('2026-08-01', '2026-10-31', 2, { finalizedAutomatically: true }),
  cycle('2026-05-01', '2026-07-31', 1, { source: 'SRP_IMPORT', figuresSource: 'SRP_IMPORT' }),
  cycle('2026-02-01', '2026-04-30', 0, { status: 'NONE', figures: [] }),
];

describe('Cluster Growth Profile', () => {
  const srp = SRP.clusterGrowth;
  const headers = columns(CLUSTER_GROWTH).map(c => c.header);

  test("SRP's 79 columns, header texts in SRP's order, then our Status", () => {
    expect(headers.slice(0, srp.width)).toEqual(srp.columns);
    expect(headers).toHaveLength(srp.width + 1);
    expect(headers[srp.width]).toEqual(['Status', 'Status', 'Status']);
  });

  test("both sheets: SRP's names and merges (and Status's own); Latest Cycle the newest with figures, All Cycles oldest first", async () => {
    const bytes = await writeWorkbook(growthSheets(CLUSTER_GROWTH, place, CYCLES));
    const status = `${letters(srp.width + 1)}1:${letters(srp.width + 1)}3`;
    for (const sheet of [1, 2]) {
      const file = readBack(bytes, sheet);
      expect(file.sheetNames).toEqual(srp.sheets);
      expect([...file.merges].sort()).toEqual([...srp.merges, status].sort());
      expect(file.cells.A1).toBe('Cluster');
      expect(file.cells.J1).toBe(srp.columns[9][0]);
      expect(file.cells.J2).toBe('Book 1');
    }
    const latest = readBack(bytes, 1).cells;
    expect([latest.H4, latest.I4, latest.CB4]).toEqual([serial('2026-11-01'), serial('2027-01-31'), 'Preliminary']);
    expect(latest.A5).toBeUndefined();
    const all = readBack(bytes, 2).cells;
    expect([all.H4, all.H5, all.H6, all.H7]).toEqual([serial('2026-05-01'), serial('2026-08-01'), serial('2026-11-01'), undefined]);
    expect([all.CB4, all.CB5, all.CB6]).toEqual(['Final (from SRP)', 'Final (by itself)', 'Preliminary']);
    // The cluster, then the columns cluster-notebook has no key for left empty, Region and National Community from SRP.
    expect([all.A4, all.B4, all.C4, all.D4, all.E4, all.F4]).toEqual(['Made-up Cluster', undefined, undefined, 'Made-up Region', undefined, 'Made-up Nation']);
    expect(all.G4).toBe('Made-up h.milestone');
    // Each cycle's own figures, ours only.
    const book1 = MADE_UP_KEYS.findIndex(k => k.key === 't1.book_1');
    expect([all.J4, all.J5, all.J6]).toEqual([100 + book1, 200 + book1, 300 + book1]);
    expect(Object.values(all)).not.toContain(999);
  });
});

const KNOWN = new Map(MADE_UP_KEYS.map(k => [k.key, k]));
describe.each([
  ['Locality', LOCALITY_GROWTH, 'LOCALITY', SRP.locality],
  ['Focus Neighbourhood', FOCUS_NEIGHBOURHOOD_GROWTH, 'NUCLEUS', SRP.focusNeighbourhood],
  ['Nucleus', NUCLEUS_GROWTH, 'NUCLEUS', SRP.focusNeighbourhood],
] as const)('%s Growth Profile', (name, spec: ExportSpec, level, summary) => {
  test("its place columns as its summary's, then the cycle's dates, SRP's growth profile items that apply, and Status", () => {
    const cols = columns(spec);
    const places = summary.columns.slice(0, summary.columns.findIndex(c => c[0] === 'Date as of'));
    expect(cols.slice(0, places.length).map(c => c.header))
      .toEqual(name === 'Nucleus' ? [['Nucleus', 'Nucleus', 'Nucleus'], ...places.slice(1)] : places);
    expect(cols.slice(places.length, places.length + 2).map(c => c.header[0])).toEqual(['Start Date', 'End Date']);
    expect(cols.at(-1)?.header[0]).toBe('Status');
    const growthHeaders = SRP.clusterGrowth.columns.map(c => c.join('|'));
    const summaryItems = new Set(summary.columns.map(c => c[2]));
    for (const c of cols.slice(places.length + 2, -1)) {
      // SRP's growth profile header, or (a locality's Table 5) its summary's item in the growth profile's shape.
      expect(growthHeaders.includes(c.header.join('|')) || (c.header[0].startsWith('Table 5') && summaryItems.has(c.header[1])), c.header.join('|')).toBe(true);
      if (typeof c.source === 'object') expect(KNOWN.get(c.source.key)?.levels, c.source.key).toContain(level);
    }
  });
});

test('each level has its growth layout, as its summary', () => {
  expect(growthSpecFor({ level: 'CLUSTER', nucleusType: null })).toBe(CLUSTER_GROWTH);
  expect(growthSpecFor({ level: 'LOCALITY', nucleusType: null })).toBe(LOCALITY_GROWTH);
  expect(growthSpecFor({ level: 'NUCLEUS', nucleusType: 'Neighborhood' })).toBe(FOCUS_NEIGHBOURHOOD_GROWTH);
  expect(growthSpecFor({ level: 'NUCLEUS', nucleusType: 'Other' })).toBe(NUCLEUS_GROWTH);
  expect(growthTitles(CLUSTER_GROWTH).t3).toBe('Table 3: Expansion during Cycles of Activities');
  expect(statusText(CYCLES[2])).toBe('Final (by itself)');
});
