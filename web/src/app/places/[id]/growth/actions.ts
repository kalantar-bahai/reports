'use server';

import { revalidatePath } from 'next/cache';
import {
  ClusterNotebookCodedError, ClusterNotebookForbiddenError, editCycleDates, finalizeCycleFigures, NotFoundError,
  reopenCycleFigures, setCycleComment,
} from '@/lib/clusterNotebook';
import { isSignedIn } from '@/lib/session';

// The growth profile's buttons (#18). cluster-notebook decides who may do what and when; its refusal comes back as its
// code, for the page to say in words.

/** What went wrong: cluster-notebook's code, or signedOut / failed; null when it was done. */
export type CycleResult = string | null;

/** Codes the page has words for; any other is "failed". */
const CODES = new Set(['FORBIDDEN', 'NOT_FOUND', 'CYCLE_FINAL', 'CYCLE_NOT_ENDED', 'IMPORTED', 'NOT_IN_CLUSTER', 'BAD_DATES',
  'OVERLAP', 'CYCLE_ENDED']);

const id = (v: unknown): v is string => typeof v === 'string' && v !== '' && v.length <= 200;
/** A stored cycle's id, or null for the begun one that isn't stored yet. */
const cycle = (v: unknown): v is string | null => v === null || id(v);
const date = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

async function act(what: string, placeId: string, valid: boolean, run: () => Promise<unknown>): Promise<CycleResult> {
  if (!(await isSignedIn())) return 'signedOut';
  if (!valid) return 'failed';
  try {
    await run();
  } catch (error) {
    if (error instanceof ClusterNotebookForbiddenError) return 'FORBIDDEN';
    if (error instanceof NotFoundError) return 'NOT_FOUND';
    if (error instanceof ClusterNotebookCodedError && CODES.has(error.code)) return error.code;
    console.error(`${what} failed`, error);
    return 'failed';
  }
  revalidatePath(`/places/${encodeURIComponent(placeId)}/growth`);
  return null;
}

/** No cycleId: the begun cycle starting on cycleStart, not stored yet. */
export async function finalizeAction(cycleId: string | null, placeId: string, cycleStart: string): Promise<CycleResult> {
  return act('finalizeCycleFigures', placeId, cycle(cycleId) && id(placeId) && date(cycleStart),
    () => finalizeCycleFigures(cycleId, placeId, cycleStart));
}

/** Reopens final figures; the reason is required. */
export async function reopenAction(cycleId: string, placeId: string, reason: string): Promise<CycleResult> {
  return act('reopenCycleFigures', placeId, id(cycleId) && id(placeId) && text(reason, 2000) && reason.trim() !== '',
    () => reopenCycleFigures(cycleId, placeId, reason.trim()));
}

/** Sets the place's comment on a cycle, as typed; blank clears it. */
/** No cycleId: the begun cycle starting on cycleStart, not stored yet. */
export async function commentAction(cycleId: string | null, placeId: string, comment: string, cycleStart: string): Promise<CycleResult> {
  return act('setCycleComment', placeId, cycle(cycleId) && id(placeId) && text(comment, 10_000) && date(cycleStart),
    () => setCycleComment(cycleId, placeId, comment.trim() === '' ? null : comment, cycleStart));
}

/** Changes a cycle's dates; no cycleId: the begun cycle starting on cycleStart, not stored yet, stored with these. */
export async function editDatesAction(clusterId: string, placeId: string, cycleId: string | null, cycleStart: string,
  start: string, end: string): Promise<CycleResult> {
  return act('editCycleDates', placeId, id(clusterId) && id(placeId) && cycle(cycleId) && date(cycleStart) && date(start) && date(end),
    () => editCycleDates(clusterId, start, end, cycleId, cycleStart));
}
