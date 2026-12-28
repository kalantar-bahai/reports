import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readBack } from '@/lib/excel/readBack';
import { GET } from './route';

beforeEach(() => vi.stubEnv('MADE_UP_DATA', '1'));
afterEach(() => vi.unstubAllEnvs());

const get = (id: string) => GET(new Request(`https://reports.example.com/places/${id}/cluster.xlsx`), { params: Promise.resolve({ id }) });

test('a cluster and every place in it, a sheet per layout, named for the cluster and the date', async () => {
  const res = await get('made-up-cluster');
  expect(res.status).toBe(200);
  expect(decodeURIComponent(res.headers.get('Content-Disposition')!.split("UTF-8''")[1]))
    .toBe('Cluster Summary with All Places – Made-up Cluster – 2026-12-27.xlsx');
  const bytes = new Uint8Array(await res.arrayBuffer());
  expect(readBack(bytes).sheetNames).toEqual(['Cluster Summary', 'Locality Summary', 'Focus Neighbourhood Summary', 'Nucleus Summary']);
  expect(readBack(bytes, 1).cells.A4).toBe('Made-up Cluster');
  expect(readBack(bytes, 2).cells.A4).toBe('Made-up Town');
  expect(readBack(bytes, 3).cells.A4).toBe('Made-up Neighbourhood');
  expect(readBack(bytes, 4).cells).toMatchObject({ A1: 'Nucleus', A4: 'Made-up Hamlet', B4: 'Made-up Town', C4: 'Made-up Cluster' });
});

test('only for a cluster', async () => {
  expect((await get('made-up-locality')).status).toBe(404);
  expect((await get('made-up-nowhere')).status).toBe(404);
});
