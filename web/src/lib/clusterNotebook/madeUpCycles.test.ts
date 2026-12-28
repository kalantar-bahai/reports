import { beforeEach, describe, expect, test } from 'vitest';
import { madeUp, resetMadeUpCycles } from './madeUp';
import type { ReportCycle } from './types';

beforeEach(() => resetMadeUpCycles());

const cycles = async (placeId: string) => (await madeUp.getGrowthProfile(placeId))!.cycles;
const at = (list: ReportCycle[], start: string) => list.find(c => c.start === start)!;
const codeOf = (p: Promise<unknown>) => p.then(() => null, (e: { code?: string }) => e.code);

describe('made-up cycles', () => {
  test('newest first with the next on top; every status between the places', async () => {
    const cluster = await cycles('made-up-cluster');
    expect(cluster[0]).toMatchObject({ isNext: true, id: null, start: '2027-02-01', end: '2027-04-30', status: 'NONE' });
    expect(cluster.slice(1).map(c => c.start)).toEqual([...cluster.slice(1).map(c => c.start)].sort().reverse());
    expect(at(cluster, '2026-11-01')).toMatchObject({ status: 'PRELIMINARY', ended: false, finalByItselfOn: '2027-02-10', canFinalize: false });
    expect(at(cluster, '2025-11-01')).toMatchObject({ status: 'FINAL', figuresSource: 'SRP_IMPORT', source: 'SRP_IMPORT' });
    expect(at(cluster, '2026-02-01')).toMatchObject({ status: 'FINAL', finalizedAutomatically: true });
    expect(at(await cycles('made-up-locality'), '2025-11-01').status).toBe('NONE');
    expect(at(await cycles('made-up-nucleus'), '2026-08-01')).toMatchObject({ status: 'PRELIMINARY', canFinalize: true });
    expect(at(await cycles('made-up-nucleus'), '2026-08-01').reopenReason).toMatch(/^Made-up/);
    expect(at(await cycles('made-up-hamlet'), '2026-11-01')).toMatchObject({ status: 'NONE', figures: [] });
    // Ours only: no SRP figure in a cycle, but for what only SRP holds.
    const figures = at(cluster, '2026-05-01').figures;
    expect(figures.every(f => f.srpNumber === null && f.srpYes === null)).toBe(true);
    expect(figures.find(f => f.key === 'h.region')?.srpText).toBe('Made-up Region');
  });

  test('refresh, finalize, reopen and comment, refused as cluster-notebook refuses', async () => {
    const id = 'made-up-cycle-2026-08-01';
    expect(await codeOf(madeUp.finalizeCycleFigures('made-up-cycle-2026-11-01', 'made-up-cluster'))).toBe('CYCLE_NOT_ENDED');
    expect(await codeOf(madeUp.refreshCycleFigures(id, 'made-up-cluster'))).toBe('CYCLE_FINAL');
    expect(await codeOf(madeUp.setCycleComment(id, 'made-up-cluster', 'Made-up'))).toBe('CYCLE_FINAL');
    const refreshed = await madeUp.refreshCycleFigures(id, 'made-up-nucleus');
    expect(refreshed.status).toBe('PRELIMINARY');
    const final = await madeUp.finalizeCycleFigures(id, 'made-up-nucleus');
    expect(final).toMatchObject({ status: 'FINAL', canRefresh: false, canComment: false, canReopen: true });
    expect(await codeOf(madeUp.reopenCycleFigures(id, 'made-up-nucleus', ' '))).toBe('BAD_INPUT');
    expect(await madeUp.reopenCycleFigures(id, 'made-up-nucleus', 'Made-up reason')).toMatchObject({ status: 'PRELIMINARY', reopenReason: 'Made-up reason' });
    expect((await madeUp.setCycleComment(id, 'made-up-nucleus', 'Made-up note')).comment).toBe('Made-up note');
    expect((await madeUp.setCycleComment(id, 'made-up-nucleus', '  ')).comment).toBeNull();
    // SRP's imported figures, reopened, are never worked out here.
    await madeUp.reopenCycleFigures('made-up-cycle-2025-11-01', 'made-up-cluster', 'Made-up reason');
    expect(await codeOf(madeUp.refreshCycleFigures('made-up-cycle-2025-11-01', 'made-up-cluster'))).toBe('IMPORTED');
    expect((await madeUp.finalizeCycleFigures('made-up-cycle-2025-11-01', 'made-up-cluster')).figuresSource).toBe('SRP_IMPORT');
    expect(await codeOf(madeUp.refreshCycleFigures('made-up-nowhere', 'made-up-cluster'))).toBe('NOT_FOUND');
  });

  test("dates: the next cycle is stored once they're set; an ended cycle's never change; a begun one keeps its first day", async () => {
    const stored = await madeUp.editCycleDates('made-up-cluster', '2027-02-01', '2027-05-31', null);
    expect(stored).toMatchObject({ id: 'made-up-cycle-2027-02-01', isNext: false, end: '2027-05-31' });
    expect((await cycles('made-up-cluster'))[0]).toMatchObject({ isNext: true, start: '2027-06-01' });
    expect(await codeOf(madeUp.editCycleDates('made-up-cluster', '2027-05-01', '2027-07-31', null))).toBe('OVERLAP');
    expect(await codeOf(madeUp.editCycleDates('made-up-cluster', '2026-08-01', '2027-01-31', 'made-up-cycle-2026-08-01'))).toBe('CYCLE_ENDED');
    expect(await codeOf(madeUp.editCycleDates('made-up-cluster', '2026-10-15', '2027-01-31', 'made-up-cycle-2026-11-01'))).toBe('BAD_DATES');
    expect((await madeUp.editCycleDates('made-up-cluster', '2026-11-01', '2027-01-15', 'made-up-cycle-2026-11-01')).end).toBe('2027-01-15');
  });
});
