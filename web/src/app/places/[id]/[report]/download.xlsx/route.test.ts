import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readBack } from '@/lib/excel/readBack';
import { GET } from './route';

beforeEach(() => vi.stubEnv('MADE_UP_DATA', '1'));
afterEach(() => vi.unstubAllEnvs());

const get = (id: string, report: string) =>
  GET(new Request(`https://reports.example.com/places/${id}/${report}/download.xlsx`), { params: Promise.resolve({ id, report }) });
const name = (res: Response) => decodeURIComponent(res.headers.get('Content-Disposition')!.split("UTF-8''")[1]);

test("one table in SRP's layout for the level: its header columns, then the table", async () => {
  const res = await get('made-up-locality', 'population');
  expect(res.status).toBe(200);
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(name(res)).toBe('Locality Summary – Bahá’í Population – Made-up Town – 2026-12-27.xlsx');
  const file = readBack(new Uint8Array(await res.arrayBuffer()));
  expect(file.sheetNames).toEqual(['Locality Summary']);
  expect([file.cells.A1, file.cells.B1, file.cells.C1, file.cells.D1, file.cells.E1])
    .toEqual(['Locality', 'Cluster', 'Region', 'National Community', 'Date as of']);
  expect(file.cells.F1).toBe('Table 4: Bahá’í Population');
  expect(file.cells.K3).toBe('Total Believers');
  expect(file.cells.L3).toBeUndefined();
  expect([file.cells.A4, file.cells.C4]).toEqual(['Made-up Town', 'Made-up Region']);
});

test("a nucleus's concentric circles in the Focus Neighbourhood frame", async () => {
  const res = await get('made-up-nucleus', 'concentric-circles');
  expect(name(res)).toBe('Focus Neighbourhood Summary – Concentric Circles – Made-up Neighbourhood – 2026-12-27.xlsx');
  const file = readBack(new Uint8Array(await res.arrayBuffer()));
  expect([file.cells.G1, file.cells.G2, file.cells.G3]).toEqual(['Concentric Circles', 'Total Population', 'Estimate']);
});

test('the Summary as summary.xlsx gives it', async () => {
  const res = await get('made-up-nucleus', 'summary');
  expect(name(res)).toBe('Focus Neighbourhood Summary – Made-up Neighbourhood – 2026-12-27.xlsx');
});

test("no file for a table the level hasn't, an unknown report, or an unknown place", async () => {
  expect((await get('made-up-locality', 'expansion')).status).toBe(404);
  expect((await get('made-up-nucleus', 'community-development')).status).toBe(404);
  expect((await get('made-up-locality', 'concentric-circles')).status).toBe(404);
  expect((await get('made-up-cluster', 'nonsense')).status).toBe(404);
  expect((await get('made-up-nowhere', 'institute')).status).toBe(404);
});

test('signed out is 401', async () => {
  vi.stubEnv('MADE_UP_DATA', undefined);
  vi.doMock('@clerk/nextjs/server', () => ({ auth: async () => ({ userId: null }) }));
  vi.resetModules();
  const { GET: signedOut } = await import('./route');
  expect((await signedOut(new Request('https://reports.example.com/x'), { params: Promise.resolve({ id: 'made-up-cluster', report: 'institute' }) })).status).toBe(401);
});
