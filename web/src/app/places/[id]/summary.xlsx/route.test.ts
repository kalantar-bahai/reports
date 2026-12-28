import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readBack } from '@/lib/excel/readBack';
import { GET } from './route';

beforeEach(() => vi.stubEnv('MADE_UP_DATA', '1'));
afterEach(() => vi.unstubAllEnvs());

const get = (id: string) => GET(new Request(`https://reports.example.com/places/${id}/summary.xlsx`), { params: Promise.resolve({ id }) });

test("a locality's summary as SRP's Locality Summary, named for the place and date", async () => {
  const res = await get('made-up-locality');
  expect(res.status).toBe(200);
  expect(res.headers.get('Content-Type')).toContain('spreadsheetml');
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(decodeURIComponent(res.headers.get('Content-Disposition')!.split("UTF-8''")[1]))
    .toBe('Locality Summary – Made-up Town – 2026-12-27.xlsx');
  const file = readBack(new Uint8Array(await res.arrayBuffer()));
  expect(file.sheetNames).toEqual(['Locality Summary']);
  expect(file.cells.A4).toBe('Made-up Town');
  expect(file.cells.B4).toBe('Made-up Cluster');
  // Region and National Community: SRP's text.
  expect([file.cells.C4, file.cells.D4]).toEqual(['Made-up Region', 'Made-up Nation']);
});

test('each level gets its own layout', async () => {
  const sheet = async (id: string) => readBack(new Uint8Array(await (await get(id)).arrayBuffer())).sheetNames[0];
  expect(await sheet('made-up-cluster')).toBe('Cluster Summary');
  expect(await sheet('made-up-nucleus')).toBe('Focus Neighbourhood Summary');
  expect(await sheet('made-up-hamlet')).toBe('Nucleus Summary');
});

test('an unknown place is 404, and signed out is 401', async () => {
  expect((await get('made-up-nowhere')).status).toBe(404);
  vi.stubEnv('MADE_UP_DATA', undefined);
  vi.doMock('@clerk/nextjs/server', () => ({ auth: async () => ({ userId: null }) }));
  vi.resetModules();
  const { GET: signedOut } = await import('./route');
  expect((await signedOut(new Request('https://reports.example.com/x'), { params: Promise.resolve({ id: 'made-up-cluster' }) })).status).toBe(401);
});
