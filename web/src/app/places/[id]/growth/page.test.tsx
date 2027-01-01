import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('next-intl/server', async () => (await import('@/test/intl')).intlServer);
vi.mock('next/server', () => ({ connection: async () => {}, after: (run: () => void) => run() }));
vi.mock('next/cache', () => ({ revalidatePath: () => {} }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); }, useRouter: () => ({ push: () => {} }) }));

import { WithIntl } from '@/test/intl';
import { madeUp, resetMadeUpCycles } from '@/lib/clusterNotebook/madeUp';
import GrowthPage from './page';

beforeEach(() => { vi.stubEnv('MADE_UP_DATA', '1'); resetMadeUpCycles(); });
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const render = async (id: string, cycles?: string) =>
  renderToStaticMarkup(<WithIntl>{await GrowthPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({ cycles }) })}</WithIntl>);
/** The cycles a table shows, by their first day, top to bottom. */
const rowsOf = (html: string) => [...new Set([...html.matchAll(/data-cycle="([^"]+)"/g)].map(m => m[1]))];

describe('a growth profile with made-up data', () => {
  test("logs where its time went (#30): counts and ms only, never the place", async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    await render('made-up-cluster');
    expect(info).toHaveBeenCalledTimes(1);
    const line = info.mock.calls[0][0] as string;
    expect(line).toMatch(/^timing growth: total=\d+ms auth=\d+ms data=\d+ms render=-?\d+ms cycles=13 live=1 final=\d+ imported=\d+ up=\d+ms$/);
    expect(line).not.toContain('made-up');
  });

  test('a cluster: the current cycle, not stored yet, with its figures and buttons; the last 4 cycles oldest first, each table', async () => {
    const html = await render('made-up-cluster');
    expect(html).toContain('Current cycle · Nov 1, 2026 – Jan 31, 2027');
    expect(html).toMatch(/Preliminary · worked out [^·]+ · becomes final by itself Feb 10, 2027 if not finalized · Computed here/);
    expect(html).toMatch(/data-panel="2026-11-01"[^]*?Add comment[^]*?Edit dates/);
    // Worked out afresh on each read, so no Refresh; not ended, so not finalized yet; no cycle listed that hasn't begun.
    expect(html).not.toContain('Refresh figures');
    expect(html).not.toContain('Refresh and finalize');
    expect(html).not.toContain('Next cycle');
    expect(rowsOf(html)).toEqual(['2026-02-01', '2026-05-01', '2026-08-01', '2026-11-01']);
    for (const title of ['Table 1:', 'Table 2: Core Activities', 'Table 3: Expansion during Cycles of Activities', 'Table 4:', 'Table 5:']) {
      expect(html).toContain(title);
    }
    expect(html).not.toContain('Concentric Circles</h2>');
    for (const part of ['1a · Books 1–7', '1d · Branch courses', 'Attendance (total)', 'Friends of the faith']) expect(html).toContain(part);
    expect(html).toContain('href="/places/made-up-cluster/growth/download.xlsx"');
    expect(html).toMatch(/aria-current="page"[^>]*data-range="4"/);
  });

  test("each row's status: SRP's own, final, preliminary", async () => {
    const html = await render('made-up-cluster', 'all');
    expect(rowsOf(html)).toHaveLength(13);
    expect(rowsOf(html)[0]).toBe('2023-11-01');
    expect(html).toContain('All (since Nov 2023)');
    expect(html).toMatch(/data-cycle="2023-11-01"[^]*?From SRP/);
    expect(html).toMatch(/data-cycle="2026-05-01"[^]*?>Final</);
    expect(html).toMatch(/data-cycle="2026-11-01"[^]*?Preliminary/);
    expect(rowsOf(await render('made-up-cluster', '8'))).toHaveLength(8);
  });

  test("a cluster's Stage of Development per cycle, first, under About this place; none below a cluster", async () => {
    const html = await render('made-up-cluster', 'all');
    expect(html.indexOf('About this place')).toBeLessThan(html.indexOf('Table 1:'));
    expect(html).toContain('Stage of Development');
    expect(html).toMatch(/data-cycle="2024-08-01"[^]*?From SRP[^]*?Milestone 1/);
    expect(html).toMatch(/data-cycle="2026-11-01"[^]*?Preliminary[^]*?Milestone 3/);
    expect(await render('made-up-locality')).not.toContain('Stage of Development');
  });

  test('a locality: only the cycles worked out for it, no Table 3, Table 5 as Yes or No', async () => {
    const html = await render('made-up-locality', 'all');
    expect(rowsOf(html)).toEqual(['2026-02-01', '2026-05-01', '2026-08-01', '2026-11-01']);
    expect(html).not.toContain('Table 3');
    expect(html).toContain('Has Home Visits');
    expect(html).toContain('All (since Feb 2026)');
  });

  test('a nucleus: a reopened cycle with its reason and Refresh and finalize, then the circles', async () => {
    const html = await render('made-up-nucleus');
    expect(html).toContain('Cycle · Aug 1, 2026 – Oct 31, 2026');
    expect(html).toMatch(/Reopened Dec 2, 2026, 2:05\sPM EST: Made-up reason: two study circles were recorded late\./);
    expect(html).toMatch(/data-panel="2026-08-01"[^]*Refresh and finalize/);
    // A reopened cycle isn't made final by itself again.
    expect(html).not.toMatch(/data-panel="2026-08-01"[^]*?becomes final by itself/);
    expect(html).toContain('Concentric Circles');
    expect(html).toContain('Estimate');
    expect(html).not.toContain('Table 5');
  });

  test('a cycle with no figures yet says so, and is not a row', async () => {
    const real = madeUp.getGrowthProfile;
    vi.spyOn(madeUp, 'getGrowthProfile').mockImplementation(async id => {
      const profile = (await real(id))!;
      return { ...profile, cycles: profile.cycles.map(c => (c.id === null ? { ...c, status: 'NONE' as const, figuresSource: null, figures: [] } : c)) };
    });
    const html = await render('made-up-hamlet');
    expect(html).toMatch(/data-panel="2026-11-01"[^]*?No figures yet/);
    expect(rowsOf(html)).not.toContain('2026-11-01');
  });

  test('comments: newest first, draft while preliminary; Reopen on a final cycle for an Administrator', async () => {
    const html = await render('made-up-cluster');
    expect(html).toContain('Cycle comments');
    const comments = [...html.matchAll(/data-comment="([^"]+)"/g)].map(m => m[1]);
    expect(comments).toEqual(['2026-11-01', '2026-08-01', '2026-05-01', '2026-02-01']);
    expect(html).toMatch(/data-comment="2026-11-01"[^]*?draft[^]*?Add comment[^]*?No comment\./);
    expect(html).toMatch(/data-comment="2026-08-01"[^]*?Reopen[^]*?Made-up comment: home visits/);
  });

  test("no buttons where cluster-notebook allows none; a final cycle's comment read-only", async () => {
    const real = madeUp.getGrowthProfile;
    vi.spyOn(madeUp, 'getGrowthProfile').mockImplementation(async id => {
      const profile = (await real(id))!;
      return { ...profile, cycles: profile.cycles.map(c => ({ ...c, canFinalize: false, canReopen: false, canComment: false, canEditDates: false })) };
    });
    const html = await render('made-up-cluster');
    for (const button of ['Refresh figures', 'Refresh and finalize', 'Edit comment', 'Add comment', 'Reopen', 'Edit dates']) {
      expect(html).not.toContain(button);
    }
    expect(html).not.toContain('Only people who may edit');
    expect(html).toContain('Made-up comment: home visits');
  });

  test('an unknown place is not found', async () => {
    expect(await render('made-up-nowhere')).toContain('This wasn’t found.');
  });
});
