import { beforeEach, describe, expect, test } from 'vitest';
import { madeUp, resetMadeUpCycles } from './madeUp';
import type { ReportCycle } from './types';

beforeEach(() => resetMadeUpCycles());

const cycles = async (placeId: string) => (await madeUp.getGrowthProfile(placeId))!.cycles;
const at = (list: ReportCycle[], start: string) => list.find(c => c.start === start)!;
const codeOf = (p: Promise<unknown>) => p.then(() => null, (e: { code?: string }) => e.code);

describe('made-up cycles', () => {
  test('newest first, the begun one on top not stored yet, with figures; none not begun; every status between the places', async () => {
    const cluster = await cycles('made-up-cluster');
    expect(cluster[0]).toMatchObject({ id: null, begun: true, ended: false, start: '2026-11-01', end: '2027-01-31', status: 'PRELIMINARY',
      figuresSource: 'COMPUTED', finalByItselfOn: '2027-02-10', canFinalize: false, canComment: true, canEditDates: true });
    expect(cluster[0].figures.length).toBeGreaterThan(0);
    expect(Date.parse(cluster[0].computedAt!)).toBeGreaterThan(Date.now() - 60_000);
    expect(cluster.every(c => c.begun)).toBe(true);
    expect(cluster.map(c => c.start)).toEqual([...cluster.map(c => c.start)].sort().reverse());
    expect(at(cluster, '2025-11-01')).toMatchObject({ status: 'FINAL', figuresSource: 'SRP_IMPORT', source: 'SRP_IMPORT' });
    expect(at(cluster, '2026-02-01')).toMatchObject({ status: 'FINAL', finalizedAutomatically: true });
    expect(at(await cycles('made-up-locality'), '2025-11-01').status).toBe('NONE');
    expect(at(await cycles('made-up-nucleus'), '2026-08-01')).toMatchObject({ status: 'PRELIMINARY', canFinalize: true });
    expect(at(await cycles('made-up-nucleus'), '2026-08-01').reopenReason).toMatch(/^Made-up/);
    expect(at(await cycles('made-up-hamlet'), '2026-11-01')).toMatchObject({ id: null, status: 'PRELIMINARY' });
    // Ours only: no SRP figure in a cycle, but for what only SRP holds.
    const figures = at(cluster, '2026-05-01').figures;
    expect(figures.every(f => f.srpNumber === null && f.srpYes === null)).toBe(true);
    expect(figures.find(f => f.key === 'h.region')?.srpText).toBe('Made-up Region');
  });

  test('finalize, reopen and comment, refused as cluster-notebook refuses', async () => {
    const id = 'made-up-cycle-2026-08-01';
    expect(await codeOf(madeUp.finalizeCycleFigures(null, 'made-up-cluster', '2026-11-01'))).toBe('CYCLE_NOT_ENDED');
    expect(await codeOf(madeUp.setCycleComment(id, 'made-up-cluster', 'Made-up', '2026-08-01'))).toBe('CYCLE_FINAL');
    const final = await madeUp.finalizeCycleFigures(id, 'made-up-nucleus', '2026-08-01');
    expect(final).toMatchObject({ status: 'FINAL', canComment: false, canReopen: true });
    expect(await codeOf(madeUp.reopenCycleFigures(id, 'made-up-nucleus', ' '))).toBe('BAD_INPUT');
    expect(await madeUp.reopenCycleFigures(id, 'made-up-nucleus', 'Made-up reason')).toMatchObject({ status: 'PRELIMINARY', reopenReason: 'Made-up reason' });
    expect((await madeUp.setCycleComment(id, 'made-up-nucleus', 'Made-up note', '2026-08-01')).comment).toBe('Made-up note');
    expect((await madeUp.setCycleComment(id, 'made-up-nucleus', '  ', '2026-08-01')).comment).toBeNull();
    // SRP's imported figures, reopened, are made final again as they are.
    await madeUp.reopenCycleFigures('made-up-cycle-2025-11-01', 'made-up-cluster', 'Made-up reason');
    expect((await madeUp.finalizeCycleFigures('made-up-cycle-2025-11-01', 'made-up-cluster', '2025-11-01')).figuresSource).toBe('SRP_IMPORT');
    expect(await codeOf(madeUp.finalizeCycleFigures('made-up-nowhere', 'made-up-cluster', '2026-11-01'))).toBe('NOT_FOUND');
  });

  test('the begun cycle is stored on its first write, and keeps what was written', async () => {
    expect(await codeOf(madeUp.finalizeCycleFigures(null, 'made-up-cluster', '2026-11-01'))).toBe('CYCLE_NOT_ENDED');
    expect((await cycles('made-up-cluster'))[0].id).toBeNull();
    // Named by its first day: one that isn't the begun cycle isn't found.
    expect(await codeOf(madeUp.setCycleComment(null, 'made-up-cluster', 'Made-up', '2027-02-01'))).toBe('NOT_FOUND');
    const stored = await madeUp.setCycleComment(null, 'made-up-locality', 'Made-up note', '2026-11-01');
    expect(stored).toMatchObject({ id: 'made-up-cycle-2026-11-01', source: 'HERE', comment: 'Made-up note', status: 'PRELIMINARY' });
    expect((await cycles('made-up-locality'))[0]).toMatchObject({ id: 'made-up-cycle-2026-11-01', comment: 'Made-up note' });
    expect((await cycles('made-up-cluster'))[0]).toMatchObject({ id: 'made-up-cycle-2026-11-01', comment: null });
  });

  test("dates: the begun cycle is stored with them and keeps its first day; an ended cycle's never change; then the next", async () => {
    expect(await codeOf(madeUp.editCycleDates('made-up-cluster', '2026-10-15', '2027-01-31', null, '2026-11-01'))).toBe('BAD_DATES');
    const stored = await madeUp.editCycleDates('made-up-cluster', '2026-11-01', '2027-01-15', null, '2026-11-01');
    expect(stored).toMatchObject({ id: 'made-up-cycle-2026-11-01', begun: true, end: '2027-01-15' });
    expect(await codeOf(madeUp.editCycleDates('made-up-cluster', '2026-08-01', '2027-01-31', 'made-up-cycle-2026-08-01', null))).toBe('CYCLE_ENDED');
    // With the begun one stored, no cycle is listed that hasn't begun; one may still be stored ahead, after it.
    expect((await cycles('made-up-cluster'))[0].start).toBe('2026-11-01');
    expect(await codeOf(madeUp.editCycleDates('made-up-cluster', '2027-01-10', '2027-04-30', null, null))).toBe('OVERLAP');
    expect(await madeUp.editCycleDates('made-up-cluster', '2027-01-16', '2027-04-30', null, null)).toMatchObject({ begun: false, start: '2027-01-16' });
  });

  test('two begun cycles not stored yet, an ended one and the current one: each named by its first day', async () => {
    resetMadeUpCycles(11);
    const listed = await cycles('made-up-cluster');
    expect(listed.slice(0, 2)).toMatchObject([{ id: null, start: '2026-11-01', ended: false }, { id: null, start: '2026-08-01', ended: true }]);
    expect(listed[1]).toMatchObject({ status: 'PRELIMINARY', figuresSource: 'COMPUTED', canFinalize: true, canEditDates: false });
    // Edit dates on the current one stores it, and the ended one before it, never the ended one with its dates.
    const stored = await madeUp.editCycleDates('made-up-cluster', '2026-11-01', '2027-01-15', null, '2026-11-01');
    expect(stored).toMatchObject({ id: 'made-up-cycle-2026-11-01', start: '2026-11-01', end: '2027-01-15' });
    expect((await cycles('made-up-cluster')).slice(0, 2)).toMatchObject([
      { id: 'made-up-cycle-2026-11-01', end: '2027-01-15' }, { id: 'made-up-cycle-2026-08-01', end: '2026-10-31' }]);
  });
});
