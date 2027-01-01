import 'server-only';
import { after } from 'next/server';
import { cache } from 'react';
import type { ReportCycle } from './clusterNotebook/types';

// Where a page's time goes (#30), in one log line the owner can paste: fixed labels, counts and milliseconds only,
// never an id, a name, a path or a variable.

/** One cluster-notebook call: its operation name (fixed, from our own documents) and its times. */
export interface CallTiming { operation: string; ms: number; tokenMs: number; ok: boolean }

/** The cluster-notebook calls of the current server render: React's cache() keeps one list per request. */
export const callTimings = cache((): CallTiming[] => []);

/** Records a call for the request's timing line. Outside a render (a route or an action) it goes nowhere. */
export function recordCall(call: CallTiming): void {
  callTimings().push(call);
}

/** How the cycles stand: how many cluster-notebook works out afresh on each read (not final, not imported, #803). */
export function cycleCounts(cycles: Pick<ReportCycle, 'status' | 'figuresSource'>[]) {
  return {
    cycles: cycles.length,
    live: cycles.filter(c => c.status !== 'FINAL' && c.figuresSource === 'COMPUTED').length,
    final: cycles.filter(c => c.status === 'FINAL').length,
    imported: cycles.filter(c => c.figuresSource === 'SRP_IMPORT').length,
  };
}

export interface PageTiming {
  /** Sign-in's check, before any call. */
  authMs: number;
  calls: CallTiming[];
  /** From the page's start until its data was ready. */
  dataMs: number;
  /** From the page's start until the response was sent. */
  totalMs: number;
  counts: Record<string, number>;
  /** How long this server instance had been up when the page started: small after a cold start. */
  upMs: number;
}

/**
 * The line, e.g. `timing growth: total=8400ms auth=40ms data=8300ms render=100ms
 * cn.GrowthProfile=8200ms(token=30ms) cycles=14 live=2 final=2 imported=10 up=900ms`.
 */
export function timingLine(page: string, t: PageTiming): string {
  const ms = (n: number) => `${Math.round(n)}ms`;
  const calls = t.calls.map(c => `cn.${c.operation}=${ms(c.ms)}(token=${ms(c.tokenMs)}${c.ok ? '' : ',failed'})`);
  const counts = Object.entries(t.counts).map(([k, n]) => `${k}=${n}`);
  return [`timing ${page}:`, `total=${ms(t.totalMs)}`, `auth=${ms(t.authMs)}`, `data=${ms(t.dataMs)}`,
    `render=${ms(t.totalMs - t.dataMs)}`, ...calls, ...counts, `up=${ms(t.upMs)}`].join(' ');
}

/**
 * A page's clock: start it first, mark sign-in and the data, then log the line once the response is sent
 * (next/server after()), so the render is counted too.
 */
export function pageTimer(page: string) {
  const started = performance.now();
  const upMs = process.uptime() * 1000;
  let authMs = 0;
  let dataMs = 0;
  return {
    signedIn: () => { authMs = performance.now() - started; },
    loaded: () => { dataMs = performance.now() - started; },
    logWhenSent: (counts: Record<string, number>) => {
      const calls = callTimings();
      after(() => console.info(timingLine(page, { authMs, calls, dataMs, totalMs: performance.now() - started, counts, upMs })));
    },
  };
}
