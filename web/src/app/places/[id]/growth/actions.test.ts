import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath }));

import { getGrowthProfile } from '@/lib/clusterNotebook';
import { resetMadeUpCycles } from '@/lib/clusterNotebook/madeUp';
import { commentAction, editDatesAction, finalizeAction, reopenAction } from './actions';

beforeEach(() => { vi.stubEnv('MADE_UP_DATA', '1'); resetMadeUpCycles(); revalidatePath.mockClear(); });
afterEach(() => vi.unstubAllEnvs());

const cycleAt = async (placeId: string, start: string) => (await getGrowthProfile(placeId))!.cycles.find(c => c.start === start)!;

test("done: null, and the place's growth profile drawn again", async () => {
  expect(await finalizeAction('made-up-cycle-2026-08-01', 'made-up-nucleus', '2026-08-01')).toBeNull();
  expect(revalidatePath).toHaveBeenCalledWith('/places/made-up-nucleus/growth');
  expect((await cycleAt('made-up-nucleus', '2026-08-01')).status).toBe('FINAL');
  expect(await reopenAction('made-up-cycle-2026-08-01', 'made-up-nucleus', '  Made-up reason ')).toBeNull();
  expect((await cycleAt('made-up-nucleus', '2026-08-01')).reopenReason).toBe('Made-up reason');
  expect(await commentAction('made-up-cycle-2026-08-01', 'made-up-nucleus', 'Made-up note', '2026-08-01')).toBeNull();
  expect(await editDatesAction('made-up-cluster', 'made-up-cluster', null, '2026-11-01', '2026-11-01', '2027-01-15')).toBeNull();
});

test('the current cycle, not stored yet: no id, and the first write stores it (cluster-notebook #803)', async () => {
  expect((await cycleAt('made-up-cluster', '2026-11-01')).id).toBeNull();
  expect(await commentAction(null, 'made-up-cluster', 'Made-up draft', '2026-11-01')).toBeNull();
  expect(await cycleAt('made-up-cluster', '2026-11-01')).toMatchObject({ id: 'made-up-cycle-2026-11-01', comment: 'Made-up draft' });
});

test("cluster-notebook's refusal comes back as its code, and nothing is drawn again", async () => {
  expect(await finalizeAction(null, 'made-up-cluster', '2026-11-01')).toBe('CYCLE_NOT_ENDED');
  expect(await commentAction('made-up-cycle-2026-08-01', 'made-up-cluster', 'Made-up', '2026-08-01')).toBe('CYCLE_FINAL');
  expect(await editDatesAction('made-up-cluster', 'made-up-cluster', 'made-up-cycle-2026-08-01', '2026-08-01', '2026-08-01', '2027-02-28')).toBe('CYCLE_ENDED');
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('bad input is refused before cluster-notebook is asked', async () => {
  expect(await reopenAction('made-up-cycle-2026-08-01', 'made-up-cluster', '   ')).toBe('failed');
  expect(await editDatesAction('made-up-cluster', 'made-up-cluster', null, '2026-11-01', 'soon', '2027-04-30')).toBe('failed');
  expect(await finalizeAction('', 'made-up-cluster', '2026-11-01')).toBe('failed');
});
