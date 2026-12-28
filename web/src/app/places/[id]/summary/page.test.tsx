import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('next-intl/server', async () => (await import('@/test/intl')).intlServer);
vi.mock('next/server', () => ({ connection: async () => {} }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); }, useRouter: () => ({ push: () => {} }) }));

import { WithIntl } from '@/test/intl';
import SummaryPage from './page';

beforeEach(() => vi.stubEnv('MADE_UP_DATA', '1'));
afterEach(() => vi.unstubAllEnvs());

const render = async (id: string) =>
  renderToStaticMarkup(<WithIntl>{await SummaryPage({ params: Promise.resolve({ id }) })}</WithIntl>);

describe('a place summary with made-up data', () => {
  test('a cluster: its header facts, Auxiliary Board members and all five tables', async () => {
    const html = await render('made-up-cluster');
    expect(html).toContain('Made-up Cluster');
    expect(html).toContain('Auxiliary Board members');
    expect(html).toContain('Made-up Board Member');
    for (const table of ['About this place', 'Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5']) expect(html).toContain(table);
    expect(html).toContain('Devotional Meetings');
    expect(html).toContain('No. of Loc. With Home Visits');
    expect(html).toContain('href="/places/made-up-cluster/summary.xlsx"');
    expect(html).toContain('href="/places/made-up-cluster/cluster.xlsx"');
    // The places below it, in a place search, not a list of links.
    expect(html).toContain('Go to a locality or nucleus here');
    expect(html).not.toContain('href="/places/made-up-locality/summary"');
  });

  test("SRP's table titles from cluster-notebook, and Table 1 in its four parts", async () => {
    const html = await render('made-up-cluster');
    expect(html).toContain('Table 1: Youth and Adults Who Have Completed Courses of the Training Institute');
    expect(html).toContain('Table 2: Core Activities');
    for (const part of ['1a · Books 1–7', '1b · Books 8–10', '1c · Books 11–14', '1d · Branch courses']) expect(html).toContain(part);
    expect(html).not.toContain('Other courses');
    // Every part is drawn; only the first is shown until another tab is chosen.
    expect(html.match(/role="tabpanel"/g)).toHaveLength(4);
    expect(html.match(/role="tabpanel"[^>]*hidden=""/g)).toHaveLength(3);
    // Table 2: SRP's three measures beside ours.
    expect(html).toContain('SRP attendance');
  });

  test('the tables come in SRP\'s order', async () => {
    const html = await render('made-up-cluster');
    const at = ['About this place', 'Table 1:', 'Table 2:', 'Table 3:', 'Table 4:', 'Table 5:'].map(s => html.indexOf(s));
    expect(at.every(i => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  test('a locality: no Table 3, Table 5 as yes or no, and the breadcrumb from its cluster', async () => {
    const html = await render('made-up-locality');
    expect(html).toContain('Table 5');
    expect(html).not.toContain('Table 3');
    expect(html).toContain('Has Home Visits');
    expect(html).toMatch(/href="\/places\/made-up-cluster\/summary"[^>]*>Made-up Cluster<\/a>[^]*›[^]*aria-current="page"[^>]*>Made-up Town/);
    expect(html).not.toContain('Auxiliary Board members');
    expect(html).not.toContain('cluster.xlsx');
    expect(html).toContain('Go to a locality or nucleus here');
  });

  test('a nucleus: Tables 1, 2 and 4 only, and no devotional meetings', async () => {
    const html = await render('made-up-nucleus');
    for (const table of ['Table 1', 'Table 2', 'Table 4']) expect(html).toContain(table);
    for (const table of ['Table 3', 'Table 5']) expect(html).not.toContain(table);
    expect(html).not.toContain('Devotional Meetings');
    expect(html).toContain('Children&#x27;s Classes');
    // Up to its locality and cluster, both links.
    expect(html).toContain('href="/places/made-up-locality/summary"');
    expect(html).toContain('href="/places/made-up-cluster/summary"');
  });

  test("the owner's words for attendance, SRP's figure beside ours, and when the data is from", async () => {
    const html = await render('made-up-cluster');
    expect(html).toContain('Attendance (total)');
    expect(html).toContain('Friends of the faith');
    expect(html).toContain('Friends of the faith are those attending who are not registered.');
    // In a list (the header facts, Tables 3-5) and in Tables 1 and 2.
    expect(html).toContain('SRP has');
    expect(html).toContain('bg-[#fefcbf] font-semibold');
    expect(html).toContain('bg-[#fefcbf]');
    // In the cluster's own time: 14:05 UTC is 9:05 in New York.
    expect(html).toContain('Data as of Dec 27, 2026, 9:05');
    expect(html).toContain('EST');
    // Not recorded is a dash, said to screen readers.
    expect(html).toContain('not recorded');
  });

  test('an unknown place, or one not yours to see, says so', async () => {
    expect(await render('made-up-nowhere')).toContain('This wasn’t found');
  });
});
