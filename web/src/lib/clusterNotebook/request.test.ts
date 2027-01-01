import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(async () => ({ getToken: vi.fn(async () => 'test-token') })),
}));

vi.mock('../timing', () => ({ recordCall: vi.fn() }));

import { auth } from '@clerk/nextjs/server';
import { recordCall } from '../timing';
import { ClusterNotebookCodedError, ClusterNotebookForbiddenError, ClusterNotebookTimeoutError, request, SLOW_MS, TIME_LIMIT_MS } from './request';
import { problemOf } from '../problem';

const mockFetch = vi.fn();

function jsonResponse(body: unknown, ok = true, status = 200) {
  return { ok, status, statusText: ok ? 'OK' : 'Error', json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', mockFetch);
});

describe('request', () => {
  test("records each call for the page's timing line (#30): its operation and ms, never its variables", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ data: { me: null } }));
    await request('query GetMe { me { id } }', { placeId: 'made-up-secret' });
    mockFetch.mockResolvedValueOnce(jsonResponse({ errors: [{ message: 'no' }] }));
    await expect(request('query GetMe { me { id } }')).rejects.toThrow();
    mockFetch.mockRejectedValueOnce(new Error('down'));
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    await expect(request('query GetMe { me { id } }')).rejects.toThrow('down');
    const calls = vi.mocked(recordCall).mock.calls.map(([c]) => c);
    expect(calls.map(c => [c.operation, c.ok])).toEqual([['GetMe', true], ['GetMe', false], ['GetMe', false]]);
    expect(JSON.stringify(calls)).not.toContain('made-up-secret');
  });

  test('forwards the Clerk session token as a Bearer Authorization header', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ data: { me: null } }));
    await request('query GetMe { me { id } }');
    const [, init] = mockFetch.mock.calls[0];
    expect(init.headers.Authorization).toBe('Bearer test-token');
  });

  test('sends unauthenticated, with a warning, when there is no session token', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(auth).mockResolvedValueOnce({ getToken: vi.fn(async () => null) } as never);
    mockFetch.mockResolvedValue(jsonResponse({ data: { me: null } }));
    await expect(request('query GetMe { me { id } }')).resolves.toEqual({ me: null });
    const [, init] = mockFetch.mock.calls[0];
    expect('Authorization' in init.headers).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  test('FORBIDDEN becomes ClusterNotebookForbiddenError, whatever the message', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ errors: [{ message: 'Not authenticated.', extensions: { code: 'FORBIDDEN' } }] }));
    await expect(request('query { me { id } }')).rejects.toBeInstanceOf(ClusterNotebookForbiddenError);
  });

  test('another code becomes ClusterNotebookCodedError carrying the code', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ errors: [{ message: 'No such circle', extensions: { code: 'NOT_FOUND' } }] }));
    const err = await request('query { me { id } }').catch((e: Error) => e) as ClusterNotebookCodedError;
    expect(err).toBeInstanceOf(ClusterNotebookCodedError);
    expect(err.code).toBe('NOT_FOUND');
    expect(err.upstreamMessage).toBe('No such circle');
  });

  test('an uncoded error is a plain Error with the upstream message', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ errors: [{ message: 'boom' }] }));
    const err = await request('query { me { id } }').catch((e: Error) => e) as ClusterNotebookCodedError;
    expect(err).not.toBeInstanceOf(ClusterNotebookForbiddenError);
    expect(err).not.toBeInstanceOf(ClusterNotebookCodedError);
    expect(err.message).toContain('boom');
  });

  test('an HTTP failure throws', async () => {
    mockFetch.mockResolvedValue(jsonResponse({}, false, 502));
    await expect(request('query { me { id } }')).rejects.toThrow('502');
  });

  describe('time limit and timings', () => {
    test('every request carries a time limit', async () => {
      mockFetch.mockResolvedValue(jsonResponse({ data: { me: null } }));
      await request('query GetMe { me { id } }');
      expect(mockFetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    });

    test('a request that outlasts the limit becomes the "try again" problem, logged by operation and time only', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      // The limit's signal, fired here: Node's AbortSignal.timeout doesn't follow fake timers.
      const limit = new AbortController();
      const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
      // Like fetch: rejects with the signal's reason when it aborts.
      mockFetch.mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
      }));
      const pending = request('query MyStudyCircles { myStudyCircles { id } }', { secret: 'Pat Example' }).catch(e => e);
      await vi.waitFor(() => expect(mockFetch).toHaveBeenCalled());
      limit.abort(new DOMException('The operation timed out.', 'TimeoutError'));
      const failure = await pending;
      expect(timeout).toHaveBeenCalledWith(TIME_LIMIT_MS);
      expect(failure).toBeInstanceOf(ClusterNotebookTimeoutError);
      expect(problemOf(failure)).toBe('failed');
      const logged = error.mock.calls.flat().join(' ');
      expect(logged).toMatch(/MyStudyCircles timed out after \d+ ms/);
      expect(logged).not.toMatch(/Pat Example|test-token/);
      timeout.mockRestore();
      error.mockRestore();
    });

    test('a slow answer is logged with its time', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const now = vi.spyOn(performance, 'now');
      now.mockReturnValueOnce(0).mockReturnValue(SLOW_MS + 500);
      mockFetch.mockResolvedValue(jsonResponse({ data: { me: null } }));
      await request('query GetMe { me { id } }');
      expect(warn.mock.calls.flat().join(' ')).toMatch(/GetMe slow: 2500 ms/);
      now.mockRestore();
      warn.mockRestore();
    });
  });
});
