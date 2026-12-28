import { describe, expect, test } from 'vitest';
import { writeWorkbook } from '@/lib/excel';
import { readBack } from '@/lib/excel/readBack';
import { MADE_UP_KEYS } from '@/lib/clusterNotebook/madeUpKeys';
import type { ReportFigure, ReportFigures, ReportLevel, ReportPlace } from '@/lib/clusterNotebook/types';
import {
  CLUSTER_FILE, CLUSTER_SUMMARY, FOCUS_NEIGHBOURHOOD_SUMMARY, LOCALITY_SUMMARY, NUCLEUS_SUMMARY, clusterSheets, columns, fileName, rowOf, sheetOf,
  specFor, type ExportSpec,
} from './exports';
// SRP's sample exports (owner, 2026-12-27): every column's three header texts, merged cells repeated, and the merges.
import SRP from './srpHeaders.fixture.json';

/** "A", "B", ... "AA": a 1-based column's letters. */
const letters = (n: number): string => (n > 26 ? letters(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
/** Excel's day number for a date (days since 1899-12-30). */
const serial = (date: string) => (Date.parse(`${date}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000;

/** The places from the cluster down: a cluster, then a locality where the path has one, then a nucleus. */
function placesOf(level: ReportLevel, path: string[], nucleusType: string | null): ReportPlace[] {
  const levels: ReportLevel[] = level === 'NUCLEUS'
    ? (path.length === 3 ? ['CLUSTER', 'LOCALITY', 'NUCLEUS'] : ['CLUSTER', 'NUCLEUS']) : (['CLUSTER', 'LOCALITY'] as ReportLevel[]).slice(0, path.length);
  return path.map((name, i) => ({ id: `made-up-${i}`, name, level: levels[i], nucleusType: levels[i] === 'NUCLEUS' ? nucleusType : null }));
}

// Made-up figures: every key, with a few kinds of value at known places.
function report(level: ReportLevel, path: string[], nucleusType: string | null = level === 'NUCLEUS' ? 'Neighborhood' : null): ReportFigures {
  const figures: ReportFigure[] = MADE_UP_KEYS.map((k, i) => ({
    key: k.key, kind: k.kind, number: k.kind === 'NUMBER' ? i : null, yes: k.kind === 'YES_NO' ? i % 2 === 0 : null,
    text: k.kind === 'TEXT' ? `Made-up ${k.key}` : null, srpNumber: 999, srpYes: null,
    srpText: k.kind === 'TEXT' ? `SRP made-up ${k.key}` : null, srpReadAt: null,
  }));
  // As cluster-notebook gives them (#727): ours never held, SRP's text only.
  for (const f of figures.filter(f => f.key === 'h.region' || f.key === 'h.national_community')) f.text = null;
  // Not recorded: an empty cell, never 0.
  figures.find(f => f.key === 't1.book_2')!.number = null;
  return {
    placeId: 'made-up-place', name: path[path.length - 1], level, nucleusType: level === 'NUCLEUS' ? nucleusType : null,
    path, places: placesOf(level, path, nucleusType), children: [], start: '2026-09-28', end: '2026-12-27',
    computedAt: '2026-12-27T14:05:00Z', auxiliaryBoardMembers: [], figures,
  };
}

const CASES: [string, ExportSpec, keyof typeof SRP, ReportFigures][] = [
  ['Cluster', CLUSTER_SUMMARY, 'cluster', report('CLUSTER', ['Made-up Cluster'])],
  ['Locality', LOCALITY_SUMMARY, 'locality', report('LOCALITY', ['Made-up Cluster', 'Made-up Town'])],
  ['Focus Neighbourhood', FOCUS_NEIGHBOURHOOD_SUMMARY, 'focusNeighbourhood', report('NUCLEUS', ['Made-up Cluster', 'Made-up Town', 'Made-up FN'])],
];

describe.each(CASES)('%s Summary', (_name, spec, srpName, place) => {
  const srp = SRP[srpName];

  test("every column's header texts are SRP's, in SRP's order", () => {
    expect(spec.sheet).toBe(srp.sheet);
    expect(columns(spec).map(c => c.header)).toEqual(srp.columns);
  });

  test("the file has SRP's merges, width and sheet, and one row of our figures", async () => {
    const file = readBack(await writeWorkbook([sheetOf(spec, [place])]));
    expect(file.sheetNames).toEqual([srp.sheet]);
    expect([...file.merges].sort()).toEqual([...srp.merges].sort());
    expect(file.frozenRows).toBe(0);
    const header = columns(spec);
    expect(header).toHaveLength(srp.width);
    // Each header text at its merge's top-left cell, as SRP's file has it.
    expect(file.cells.A1).toBe(srp.columns[0][0]);
    expect(file.cells[`${letters(srp.width)}3`]).toBe(srp.columns[srp.width - 1][2]);
    const row = rowOf(spec, place);
    header.forEach((c, i) => {
      const cell = file.cells[`${letters(i + 1)}4`];
      const value = row[i];
      if (value === null) expect(cell).toBeUndefined();
      else if (value instanceof Date) expect(cell).toBe(serial('2026-12-27'));
      else expect(cell).toBe(value);
    });
    expect(file.cells.A4).toBe(place.name);
  });

  test('every figure column names a key cluster-notebook has, shown at this level', () => {
    const known = new Map(MADE_UP_KEYS.map(k => [k.key, k]));
    for (const { source } of columns(spec)) {
      if (typeof source !== 'object') continue;
      expect(known.get(source.key)?.levels, source.key).toContain(place.level);
    }
  });
});

describe('rows', () => {
  test('names, the date, numbers, Yes/No and not recorded', () => {
    const locality = CASES[1][3];
    const cols = columns(LOCALITY_SUMMARY);
    const at = (text: string) => rowOf(LOCALITY_SUMMARY, locality)[cols.findIndex(c => c.header[2] === text)];
    expect(at('Locality')).toBe('Made-up Town');
    expect(at('Cluster')).toBe('Made-up Cluster');
    expect(at('Date as of')).toEqual(new Date('2026-12-27T00:00:00Z'));
    expect(at('Book 1')).toEqual(expect.any(Number));
    expect(at('Book 2')).toBeNull();
    expect(['Yes', 'No']).toContain(at('Has Home Visits'));
    // Our figures only: SRP's 999 is never written.
    expect(rowOf(LOCALITY_SUMMARY, locality)).not.toContain(999);
  });

  test('a nucleus names its locality and cluster; one at the cluster itself has no locality', () => {
    const fn = rowOf(FOCUS_NEIGHBOURHOOD_SUMMARY, CASES[2][3]);
    expect(fn.slice(0, 3)).toEqual(['Made-up FN', 'Made-up Town', 'Made-up Cluster']);
    expect(rowOf(FOCUS_NEIGHBOURHOOD_SUMMARY, report('NUCLEUS', ['Made-up Cluster', 'Made-up FN'])).slice(0, 3))
      .toEqual(['Made-up FN', null, 'Made-up Cluster']);
  });

  test('a nucleus that is no focus neighbourhood: the same layout under "Nucleus"', () => {
    const fn = columns(FOCUS_NEIGHBOURHOOD_SUMMARY).map(c => c.header);
    const nucleus = columns(NUCLEUS_SUMMARY).map(c => c.header);
    expect(nucleus[0]).toEqual(['Nucleus', 'Nucleus', 'Nucleus']);
    expect(nucleus.slice(1)).toEqual(fn.slice(1));
    expect(NUCLEUS_SUMMARY.sheet).toBe('Nucleus Summary');
  });

  test('each level has its export; a nucleus by whether it is a focus neighbourhood', () => {
    expect(specFor({ level: 'CLUSTER', nucleusType: null })).toBe(CLUSTER_SUMMARY);
    expect(specFor({ level: 'LOCALITY', nucleusType: null })).toBe(LOCALITY_SUMMARY);
    expect(specFor({ level: 'NUCLEUS', nucleusType: 'Neighborhood' })).toBe(FOCUS_NEIGHBOURHOOD_SUMMARY);
    expect(specFor({ level: 'NUCLEUS', nucleusType: 'Other' })).toBe(NUCLEUS_SUMMARY);
    expect(specFor({ level: 'NUCLEUS', nucleusType: null })).toBe(NUCLEUS_SUMMARY);
  });

  test("Region and National Community are SRP's text; every other text, ours", () => {
    const cols = columns(CLUSTER_SUMMARY);
    const row = rowOf(CLUSTER_SUMMARY, CASES[0][3]);
    const at = (text: string) => row[cols.findIndex(c => c.header[2] === text)];
    expect(at('Region')).toBe('SRP made-up h.region');
    expect(at('National Community')).toBe('SRP made-up h.national_community');
    expect(at('Stage of Development')).toBe('Made-up h.milestone');
  });
});

describe('the cluster file', () => {
  const cluster = report('CLUSTER', ['Made-up Cluster']);
  const towns = [report('LOCALITY', ['Made-up Cluster', 'Made-up Town']), report('LOCALITY', ['Made-up Cluster', 'Made-up Village'])];
  const fn = report('NUCLEUS', ['Made-up Cluster', 'Made-up Town', 'Made-up FN']);
  const other = report('NUCLEUS', ['Made-up Cluster', 'Made-up Town', 'Made-up Hamlet'], 'Other');

  test('a sheet per layout, a row per place, in order; Nucleus Summary only when there are other nuclei', async () => {
    expect(clusterSheets([cluster, ...towns, fn]).map(s => [s.name, s.rows.map(r => r[0])])).toEqual([
      ['Cluster Summary', ['Made-up Cluster']], ['Locality Summary', ['Made-up Town', 'Made-up Village']],
      ['Focus Neighbourhood Summary', ['Made-up FN']],
    ]);
    const sheets = clusterSheets([cluster, ...towns, fn, other]);
    expect(sheets.map(s => s.name)).toEqual(['Cluster Summary', 'Locality Summary', 'Focus Neighbourhood Summary', 'Nucleus Summary']);
    const bytes = await writeWorkbook(sheets);
    expect(readBack(bytes).sheetNames).toEqual(sheets.map(s => s.name));
    const nucleus = readBack(bytes, 4);
    expect(nucleus.cells.A1).toBe('Nucleus');
    expect(nucleus.cells.A4).toBe('Made-up Hamlet');
    expect([...nucleus.merges].sort()).toEqual([...SRP.focusNeighbourhood.merges].sort());
    const localities = readBack(bytes, 2);
    expect([localities.cells.A4, localities.cells.A5]).toEqual(['Made-up Town', 'Made-up Village']);
    expect([...localities.merges].sort()).toEqual([...SRP.locality.merges].sort());
  });

  test('a cluster with no localities or nuclei still has their sheets, headers only', () => {
    expect(clusterSheets([cluster]).map(s => [s.name, s.rows.length])).toEqual([
      ['Cluster Summary', 1], ['Locality Summary', 0], ['Focus Neighbourhood Summary', 0],
    ]);
  });

  test("named for the cluster and the date", () => {
    expect(fileName(CLUSTER_FILE, cluster)).toBe('Cluster Summary with All Places – Made-up Cluster – 2026-12-27.xlsx');
  });
});

describe('fileName', () => {
  test("SRP's name, the place made safe, and the date", () => {
    const r = { ...CASES[1][3], name: 'Made-up: Town/North?' };
    expect(fileName(LOCALITY_SUMMARY, r)).toBe('Locality Summary – Made-up Town North – 2026-12-27.xlsx');
    expect(fileName(LOCALITY_SUMMARY, { ...r, name: '...' })).toBe('Locality Summary – place – 2026-12-27.xlsx');
  });
});
