import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { resetMadeUpCycles } from '@/lib/clusterNotebook/madeUp';
import { readBack } from '@/lib/excel/readBack';
import { GET } from './route';

beforeEach(() => { vi.stubEnv('MADE_UP_DATA', '1'); resetMadeUpCycles(); });
afterEach(() => vi.unstubAllEnvs());

const get = (id: string) => GET(new Request(`https://reports.example.com/places/${id}/growth/download.xlsx`), { params: Promise.resolve({ id }) });
const name = (res: Response) => decodeURIComponent(res.headers.get('Content-Disposition')!.split("UTF-8''")[1]);

test("a cluster's growth profile: Latest Cycle and All Cycles, named for its latest cycle", async () => {
  const res = await get('made-up-cluster');
  expect(res.status).toBe(200);
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(name(res)).toBe('Cluster Growth Profile – Made-up Cluster – 2027-01-31.xlsx');
  const bytes = new Uint8Array(await res.arrayBuffer());
  expect(readBack(bytes).sheetNames).toEqual(['Latest Cycle', 'All Cycles']);
  const all = readBack(bytes, 2).cells;
  // Every cycle with figures, the 9 SRP imported and the 4 made here.
  expect(all.A16).toBe('Made-up Cluster');
  expect(all.A17).toBeUndefined();
  expect([all.CB4, all.CB16]).toEqual(['Final (from SRP)', 'Preliminary']);
});

test('a locality and a nucleus: their own layouts, only the cycles worked out for them', async () => {
  const locality = readBack(new Uint8Array(await (await get('made-up-locality')).arrayBuffer()), 2).cells;
  expect([locality.A1, locality.B1, locality.E1, locality.F1]).toEqual(['Locality', 'Cluster', 'Start Date', 'End Date']);
  expect(locality.A7).toBe('Made-up Town');
  expect(locality.A8).toBeUndefined();
  const nucleus = await get('made-up-hamlet');
  expect(name(nucleus)).toBe('Nucleus Growth Profile – Made-up Hamlet – 2027-01-31.xlsx');
});

test('an unknown place is 404; signed out is 401', async () => {
  expect((await get('made-up-nowhere')).status).toBe(404);
  vi.stubEnv('MADE_UP_DATA', undefined);
  vi.doMock('@clerk/nextjs/server', () => ({ auth: async () => ({ userId: null }) }));
  vi.resetModules();
  const { GET: signedOut } = await import('./route');
  expect((await signedOut(new Request('https://reports.example.com/x'), { params: Promise.resolve({ id: 'made-up-cluster' }) })).status).toBe(401);
});
