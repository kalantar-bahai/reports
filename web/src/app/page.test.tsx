import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { clerk } = vi.hoisted(() => ({ clerk: { token: 'made-up-token' as string | null } }));
vi.mock('@clerk/nextjs/server', () => ({ auth: async () => ({ userId: 'made-up-user', getToken: async () => clerk.token }) }));
vi.mock('next-intl/server', async () => (await import('@/test/intl')).intlServer);
vi.mock('next/server', () => ({ connection: async () => {} }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); }, useRouter: () => ({ push: () => {} }) }));

import { WithIntl } from '@/test/intl';
import Home from './page';

const answer = (data: unknown) => vi.fn(async () => Response.json({ data }));
const render = async () => renderToStaticMarkup(<WithIntl>{await Home()}</WithIntl>);

beforeEach(() => { clerk.token = 'made-up-token'; vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test('no session token: "sign in again", and cluster-notebook is not asked', async () => {
  clerk.token = null;
  const fetch = answer({});
  vi.stubGlobal('fetch', fetch);
  const html = await render();
  expect(html).toContain('Your sign-in has expired.');
  expect(html).toContain('href="/sign-in"');
  expect(fetch).not.toHaveBeenCalled();
});

test('cluster-notebook knows nobody (unlinked, or its token refused): one line, and a warning in the log', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) =>
    Response.json({ data: init.body.includes('GetMe') ? { me: null } : { openablePlaces: [] } })));
  const html = await render();
  expect(html).toContain('We couldn’t match your sign-in to the cluster’s records. If this persists, tell a coordinator.');
  expect(html).not.toContain('You can’t open any place');
  expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('me=null'));
});

test('a linked person: who they are, and the places to pick', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => Response.json({
    data: init.body.includes('GetMe') ? { me: { id: 'made-up-p', firstName: 'Sam', familyName: null, nickname: null } }
      : { openablePlaces: [{ id: 'made-up-c', name: 'Made-up Cluster', type: 'CLUSTER' }] },
  })));
  const html = await render();
  expect(html).toContain('Signed in as Sam');
  expect(html).toContain('Made-up Cluster');
});
