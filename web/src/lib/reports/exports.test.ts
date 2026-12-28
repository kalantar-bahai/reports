import { describe, expect, test } from 'vitest';
import { writeWorkbook } from '@/lib/excel';
import { readBack } from '@/lib/excel/readBack';
import { MADE_UP_KEYS } from '@/lib/clusterNotebook/madeUpKeys';
import type { ReportFigure, ReportFigures, ReportLevel } from '@/lib/clusterNotebook/types';
import {
  CLUSTER_SUMMARY, FOCUS_NEIGHBOURHOOD_SUMMARY, LOCALITY_SUMMARY, NUCLEUS_SUMMARY, columns, fileName, rowOf, sheetOf, specFor, type ExportSpec,
} from './exports';
// SRP's sample exports (owner, 2026-12-27): every column's three header texts, merged cells repeated, and the merges.
import SRP from './srpHeaders.fixture.json';

/** "A", "B", ... "AA": a 1-based column's letters. */
const letters = (n: number): string => (n > 26 ? letters(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
/** Excel's day number for a date (days since 1899-12-30). */
const serial = (date: string) => (Date.parse(`${date}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000;

// Made-up figures: every key, with a few kinds of value at known places.
function report(level: ReportLevel, path: string[]): ReportFigures {
  const figures: ReportFigure[] = MADE_UP_KEYS.map((k, i) => ({
    key: k.key, kind: k.kind, number: k.kind === 'NUMBER' ? i : null, yes: k.kind === 'YES_NO' ? i % 2 === 0 : null,
    text: k.kind === 'TEXT' ? `Made-up ${k.key}` : null, srpNumber: 999, srpYes: null, srpText: null, srpReadAt: null,
  }));
  // Not recorded: an empty cell, never 0.
  figures.find(f => f.key === 't1.book_2')!.number = null;
  return {
    placeId: 'made-up-place', name: path[path.length - 1], level, path, start: '2026-09-28', end: '2026-12-27',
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

  test('each level has its export', () => {
    expect(specFor('CLUSTER')).toBe(CLUSTER_SUMMARY);
    expect(specFor('LOCALITY')).toBe(LOCALITY_SUMMARY);
    expect(specFor('NUCLEUS')).toBe(FOCUS_NEIGHBOURHOOD_SUMMARY);
  });
});

describe('fileName', () => {
  test("SRP's name, the place made safe, and the date", () => {
    const r = { ...CASES[1][3], name: 'Made-up: Town/North?' };
    expect(fileName(LOCALITY_SUMMARY, r)).toBe('Locality Summary – Made-up Town North – 2026-12-27.xlsx');
    expect(fileName(LOCALITY_SUMMARY, { ...r, name: '...' })).toBe('Locality Summary – place – 2026-12-27.xlsx');
  });
});
