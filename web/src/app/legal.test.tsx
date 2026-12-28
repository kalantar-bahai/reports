import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('next-intl/server', async () => (await import('@/test/intl')).intlServer);
vi.mock('next/server', () => ({ connection: async () => {} }));

import PrivacyPage from './privacy/page';
import TermsPage from './terms/page';

afterEach(() => vi.unstubAllEnvs());

// Server components that render async children (LegalContact): resolved by hand, a level at a time.
async function html(node: Promise<React.ReactElement>): Promise<string> {
  const resolve = async (n: unknown): Promise<unknown> => {
    if (Array.isArray(n)) return Promise.all(n.map(resolve));
    if (!n || typeof n !== 'object' || !('props' in n)) return n;
    const el = n as React.ReactElement<{ children?: unknown }>;
    if (typeof el.type === 'function') {
      const out = (el.type as (p: unknown) => unknown)(el.props);
      return resolve(out instanceof Promise ? await out : out);
    }
    return { ...el, props: { ...el.props, children: await resolve(el.props.children) } };
  };
  return renderToStaticMarkup((await resolve(await node)) as React.ReactElement);
}

describe.each([['privacy', PrivacyPage], ['terms', TermsPage]])('%s', (_name, Page) => {
  test('with LEGAL_CONTACT: its text, the email a mailto: link', async () => {
    vi.stubEnv('MADE_UP_DATA', '1');
    vi.stubEnv('LEGAL_CONTACT', 'The made-up secretary, someone@example.com');
    const page = await html(Page());
    expect(page).toContain('The made-up secretary, <a href="mailto:someone@example.com">someone@example.com</a>');
    expect(page).toContain('← Back to Reports');
  });

  test('without it: a placeholder, never anything from the code', async () => {
    vi.stubEnv('MADE_UP_DATA', '1');
    vi.stubEnv('LEGAL_CONTACT', undefined);
    expect(await html(Page())).toContain('<em>[contact information to be added]</em>');
  });
});

test("the privacy text is the owner's", async () => {
  vi.stubEnv('LEGAL_CONTACT', undefined);
  const page = await html(PrivacyPage());
  for (const text of [
    'Reports produces statistical summaries and growth profiles of community-building activities',
    'The reports show counts, not people.',
    'The Reports application is hosted on Vercel.',
    'Downloaded spreadsheets are kept wherever you save them.',
    'Preparing and finalizing a cycle is open to those who may change that place.',
    'To ask about, correct or remove your information, contact:',
  ]) expect(page).toContain(text);
});
