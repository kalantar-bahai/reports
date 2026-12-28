import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath }));

import { getGrowthProfile } from '@/lib/clusterNotebook';
import { resetMadeUpCycles } from '@/lib/clusterNotebook/madeUp';
import { commentAction, editDatesAction, finalizeAction, refreshAction, reopenAction } from './actions';

beforeEach(() => { vi.stubEnv('MADE_UP_DATA', '1'); resetMadeUpCycles(); revalidatePath.mockClear(); });
afterEach(() => vi.unstubAllEnvs());

const cycleAt = async (placeId: string, start: string) => (await getGrowthProfile(placeId))!.cycles.find(c => c.start === start)!;

test("done: null, and the place's growth profile drawn again", async () => {
  expect(await refreshAction('made-up-cycle-2026-08-01', 'made-up-nucleus')).toBeNull();
  expect(revalidatePath).toHaveBeenCalledWith('/places/made-up-nucleus/growth');
  expect(await finalizeAction('made-up-cycle-2026-08-01', 'made-up-nucleus')).toBeNull();
  expect((await cycleAt('made-up-nucleus', '2026-08-01')).status).toBe('FINAL');
  expect(await reopenAction('made-up-cycle-2026-08-01', 'made-up-nucleus', '  Made-up reason ')).toBeNull();
  expect((await cycleAt('made-up-nucleus', '2026-08-01')).reopenReason).toBe('Made-up reason');
  expect(await commentAction('made-up-cycle-2026-08-01', 'made-up-nucleus', 'Made-up note')).toBeNull();
  expect(await editDatesAction('made-up-cluster', 'made-up-cluster', null, '2027-02-01', '2027-04-30')).toBeNull();
});

test("cluster-notebook's refusal comes back as its code, and nothing is drawn again", async () => {
  expect(await finalizeAction('made-up-cycle-2026-11-01', 'made-up-cluster')).toBe('CYCLE_NOT_ENDED');
  expect(await commentAction('made-up-cycle-2026-08-01', 'made-up-cluster', 'Made-up')).toBe('CYCLE_FINAL');
  expect(await editDatesAction('made-up-cluster', 'made-up-cluster', 'made-up-cycle-2026-08-01', '2026-08-01', '2027-02-28')).toBe('CYCLE_ENDED');
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('bad input is refused before cluster-notebook is asked', async () => {
  expect(await reopenAction('made-up-cycle-2026-08-01', 'made-up-cluster', '   ')).toBe('failed');
  expect(await editDatesAction('made-up-cluster', 'made-up-cluster', null, 'soon', '2027-04-30')).toBe('failed');
  expect(await refreshAction('', 'made-up-cluster')).toBe('failed');
});
