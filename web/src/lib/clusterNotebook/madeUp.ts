import { MADE_UP_KEYS } from './madeUpKeys';
import { ClusterNotebookCodedError } from './request';
import type { Me, OpenablePlace, ReportCycle, ReportFigure, ReportFigures, ReportLevel, ReportPlace, ReportsData } from './types';

// Made-up data for local development. Loaded only through index.ts when madeUpData() is on.
// Every id starts with "made-up-": scripts/check-build.mjs looks for that in builds.

const ME: Me = { id: 'made-up-sam', firstName: 'Sam', familyName: 'Placeholder', nickname: null };

interface MadeUpPlace {
  id: string; name: string; level: ReportLevel; type: OpenablePlace['type']; nucleusType: string | null;
  /** The place above it. */
  parent: string | null;
}
// A cluster with one locality, and two nuclei there: a focus neighbourhood and a nucleus of another type.
const PLACES: MadeUpPlace[] = [
  { id: 'made-up-cluster', name: 'Made-up Cluster', level: 'CLUSTER', type: 'CLUSTER', nucleusType: null, parent: null },
  { id: 'made-up-locality', name: 'Made-up Town', level: 'LOCALITY', type: 'LOCALITY', nucleusType: null, parent: 'made-up-cluster' },
  { id: 'made-up-nucleus', name: 'Made-up Neighbourhood', level: 'NUCLEUS', type: 'SETTING', nucleusType: 'Neighborhood', parent: 'made-up-locality' },
  { id: 'made-up-hamlet', name: 'Made-up Hamlet', level: 'NUCLEUS', type: 'SETTING', nucleusType: 'Other', parent: 'made-up-locality' },
];

const ref = (p: MadeUpPlace): ReportPlace => ({ id: p.id, name: p.name, level: p.level, nucleusType: p.nucleusType });
const byId = (id: string | null) => PLACES.find(p => p.id === id);

/** The place and those above it, from the cluster down. */
function ancestry(place: MadeUpPlace): MadeUpPlace[] {
  const up = byId(place.parent);
  return up ? [...ancestry(up), place] : [place];
}

/** Below a place: a cluster's localities then all its nuclei, a locality's nuclei. */
function below(place: MadeUpPlace): MadeUpPlace[] {
  const under = (p: MadeUpPlace): MadeUpPlace[] => PLACES.filter(c => c.parent === p.id).flatMap(c => [c, ...under(c)]);
  const all = under(place);
  return [...all.filter(p => p.level === 'LOCALITY'), ...all.filter(p => p.level === 'NUCLEUS')];
}

/** A small number that stays the same for a key and place, so the made-up screens don't change between loads. */
function seeded(text: string, size: number): number {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 100_003;
  return h % size;
}

/** The circles in cluster-notebook's order, outermost first. */
const CIRCLES = [...new Set(MADE_UP_KEYS.filter(k => k.table === 'cc').map(k => k.key.split('.')[1]))];

const TEXTS: Record<string, string> = { 'h.milestone': 'Milestone 2' };
// Ours is never held for these: SRP's text only (cluster-notebook #727).
const SRP_TEXTS: Record<string, string> = { 'h.region': 'Made-up Region', 'h.national_community': 'Made-up Nation' };

/**
 * Every key, ours and SRP's: about one in eight of ours not recorded (null), SRP's held for about half the keys, and
 * one in four of those different from ours, to show each state.
 */
function figures(place: MadeUpPlace, salt = ''): ReportFigure[] {
  return MADE_UP_KEYS.map(k => {
    const s = seeded(`${place.id}:${k.key}${salt}`, 1000);
    const blank = { key: k.key, kind: k.kind, number: null, yes: null, text: null, srpNumber: null, srpYes: null, srpText: null, srpReadAt: null };
    if (!k.levels.includes(place.level)) return blank;
    const none = s % 8 === 0 && !k.key.startsWith('h.');
    const srpHeld = s % 2 === 0;
    const differs = s % 4 === 0;
    const srpReadAt = srpHeld ? '2026-12-20T09:30:00Z' : null;
    // Our concentric circles: no SRP side; each circle smaller than the one before, its named count smaller still.
    if (k.table === 'cc') {
      const circle = CIRCLES.indexOf(k.key.split('.')[1]);
      return { ...blank, number: none ? null : k.key.endsWith('.named') ? s % 20 : 400 - circle * 30 + (s % 15) };
    }
    if (k.kind === 'TEXT' && SRP_TEXTS[k.key]) return { ...blank, srpText: SRP_TEXTS[k.key], srpReadAt: '2026-12-20T09:30:00Z' };
    if (k.kind === 'TEXT') {
      const text = TEXTS[k.key] ?? null;
      return { ...blank, text, srpText: srpHeld ? text : null, srpReadAt };
    }
    if (k.kind === 'YES_NO') {
      const yes = none ? null : s % 3 !== 0;
      return { ...blank, yes, srpYes: srpHeld ? (differs ? !yes : yes) : null, srpReadAt };
    }
    const number = none ? null : s % 40;
    return { ...blank, number, srpNumber: srpHeld ? (differs ? (number ?? 0) + 2 : number) : null, srpReadAt };
  });
}

function report(place: MadeUpPlace): ReportFigures {
  return {
    placeId: place.id, name: place.name, level: place.level, nucleusType: place.nucleusType,
    path: ancestry(place).map(p => p.name), places: ancestry(place).map(ref), children: below(place).map(ref),
    start: '2026-09-28', end: '2026-12-27', computedAt: '2026-12-27T14:05:00Z',
    auxiliaryBoardMembers: place.level === 'CLUSTER' ? ['Made-up Board Member'] : [],
    figures: figures(place),
  };
}

// Cycles (cluster-notebook #722): nine imported from SRP, four made here (the last the current one), and the next. The
// places show every status between them: final by hand and by itself, reopened, preliminary, imported, none yet.
// "Today" is fixed so the screens don't change from day to day. Kept in memory, so the buttons work in dev.
export const MADE_UP_TODAY = '2026-12-28';

/** A cycle of the made-up cluster; no id while it isn't stored (the begun one, before its first write). */
interface MadeUpCycle { id: string | null; start: string; end: string; source: 'SRP_IMPORT' | 'HERE' | null }
const day = (d: Date) => d.toISOString().slice(0, 10);
/** Three months from the 1st of a month, to a month end. */
function cycleFrom(year: number, month: number): { start: string; end: string } {
  return { start: day(new Date(Date.UTC(year, month - 1, 1))), end: day(new Date(Date.UTC(year, month + 2, 0))) };
}
const addDays = (date: string, n: number) => day(new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000));

/**
 * The stored quarters: by default November 2023 to October 2026, so that the current one, November 2026 to January
 * 2027, isn't stored. Fewer for a test of several begun cycles not stored yet.
 */
function madeUpCycles(stored = 12): MadeUpCycle[] {
  return Array.from({ length: stored }, (_, i) => {
    const { start, end } = cycleFrom(2023 + Math.floor((10 + i * 3) / 12), ((10 + i * 3) % 12) + 1);
    return { id: `made-up-cycle-${start}`, start, end, source: i < 9 ? 'SRP_IMPORT' : 'HERE' };
  });
}
let cycles = madeUpCycles();

/** The cycle after this one, by default dates: from the day after, for three months. */
function after(c: { end: string }): MadeUpCycle {
  const next = addDays(c.end, 1);
  return { id: null, ...cycleFrom(Number(next.slice(0, 4)), Number(next.slice(5, 7))), source: null };
}
/** The cycle after the last one stored, begun or not. */
const pending = () => after(cycles[cycles.length - 1]);
const begun = (c: MadeUpCycle) => c.start <= MADE_UP_TODAY;
/** The begun cycles not stored yet, oldest first: usually only the current one. */
function unstored(): MadeUpCycle[] {
  const found: MadeUpCycle[] = [];
  for (let c = pending(); begun(c); c = after(c)) found.push(c);
  return found;
}

type CycleState = Pick<ReportCycle, 'status' | 'figuresSource' | 'computedAt' | 'finalizedAt' | 'finalizedAutomatically'
  | 'reopenedAt' | 'reopenReason' | 'comment' | 'commentUpdatedAt'>;
/** By the cycle's first day and the place, so a cycle keeps its state once stored. */
const states = new Map<string, CycleState>();

/** A cycle's state at a place when the dev server starts. */
function firstState(c: MadeUpCycle, place: MadeUpPlace): CycleState {
  const none: CycleState = { status: 'NONE', figuresSource: null, computedAt: null, finalizedAt: null, finalizedAutomatically: false,
    reopenedAt: null, reopenReason: null, comment: null, commentUpdatedAt: null };
  const at = (date: string) => `${date}T19:05:00Z`;
  const final = (date: string, auto: boolean): CycleState =>
    ({ ...none, status: 'FINAL', figuresSource: 'COMPUTED', computedAt: at(date), finalizedAt: at(date), finalizedAutomatically: auto });
  // SRP's cycles are imported for the cluster only, never worked out below it.
  if (c.source === 'SRP_IMPORT') {
    return place.level === 'CLUSTER' ? { ...none, status: 'FINAL', figuresSource: 'SRP_IMPORT', finalizedAt: at('2026-12-20') } : none;
  }
  // Begun and not final: worked out afresh on each read (cluster-notebook #803).
  if (c.id === null || c.end >= MADE_UP_TODAY) return { ...none, status: 'PRELIMINARY', figuresSource: 'COMPUTED' };
  const index = cycles.findIndex(x => x.start === c.start);
  const last = index === cycles.length - 1;
  // A nucleus's last cycle was reopened, and is preliminary until finalized again.
  if (last && place.level === 'NUCLEUS') {
    return { ...final(addDays(c.end, 4), false), status: 'PRELIMINARY', reopenedAt: at('2026-12-02'),
      reopenReason: 'Made-up reason: two study circles were recorded late.' };
  }
  const state = place.level === 'LOCALITY' || index === 9 ? final(addDays(c.end, 10), true) : final(addDays(c.end, 5), false);
  return last ? { ...state, comment: 'Made-up comment: home visits to families met during the summer; two new junior youth groups.',
    commentUpdatedAt: at(addDays(c.end, 3)) } : state;
}

function stateOf(c: MadeUpCycle, place: MadeUpPlace): CycleState {
  const key = `${c.start}|${place.id}`;
  if (!states.has(key)) states.set(key, firstState(c, place));
  return states.get(key)!;
}
const now = () => new Date().toISOString();

function cycleOf(c: MadeUpCycle, place: MadeUpPlace): ReportCycle {
  const state = stateOf(c, place);
  const ended = c.end < MADE_UP_TODAY;
  const final = state.status === 'FINAL';
  // Worked out afresh on each read until final; SRP's imported figures, reopened, are never worked out here.
  const live = state.status === 'PRELIMINARY' && state.figuresSource === 'COMPUTED';
  // Ours only: a cycle's figures carry no SRP side, but for the texts only SRP holds.
  // The cluster's milestone over time: 1 until 2025, then 2, then 3 from the current cycle.
  const milestone = c.start < '2025-01-01' ? 'Milestone 1' : ended ? 'Milestone 2' : 'Milestone 3';
  const cycleFigures = state.status === 'NONE' ? [] : figures(place, `:${c.start}`).map(f =>
    f.kind === 'TEXT' && SRP_TEXTS[f.key] ? f
      : { ...f, text: f.key === 'h.milestone' && f.text ? milestone : f.text, srpNumber: null, srpYes: null, srpText: null, srpReadAt: null });
  return {
    id: c.id, clusterId: PLACES[0].id, placeId: place.id, start: c.start, end: c.end, source: c.source, begun: begun(c), ended,
    finalByItselfOn: c.source === 'SRP_IMPORT' ? null : addDays(c.end, 10), ...state, computedAt: live ? now() : state.computedAt,
    figures: cycleFigures, canFinalize: ended && !final, canReopen: final, canComment: !final, canEditDates: !ended,
  };
}

/** The cycles cluster-notebook lists, newest first, stored or not. None that hasn't begun. */
const listed = (): MadeUpCycle[] => [...cycles, ...unstored()].reverse();

/** cluster-notebook's refusal, as its API gives it. */
const refused = (code: string) => new ClusterNotebookCodedError(`made-up: ${code}`, code, code);

/** Stores a cycle not stored yet, and any begun before it, as cluster-notebook does on its first write. */
function store(c: MadeUpCycle): MadeUpCycle {
  if (c.id) return c;
  const asStored = (x: MadeUpCycle): MadeUpCycle => ({ ...x, id: `made-up-cycle-${x.start}`, source: 'HERE' });
  cycles = [...cycles, ...unstored().filter(x => x.start < c.start).map(asStored), asStored(c)];
  return cycles[cycles.length - 1];
}

/**
 * Changes a place's state for a cycle, as cluster-notebook's mutations do, and answers the cycle as it is then. No
 * cycleId: the begun cycle starting on cycleStart, not stored yet, stored if the change is allowed.
 */
function change(cycleId: string | null, placeId: string, update: (state: CycleState, cycle: ReportCycle) => Partial<CycleState>,
  cycleStart?: string): ReportCycle {
  const c = cycleId === null ? listed().find(x => x.id === null && x.start === cycleStart) : cycles.find(x => x.id === cycleId);
  const place = byId(placeId);
  if (!c || !place) throw refused('NOT_FOUND');
  const state = stateOf(c, place);
  const changed = { ...state, ...update(state, cycleOf(c, place)) };
  const stored = store(c);
  states.set(`${stored.start}|${place.id}`, changed);
  return cycleOf(stored, place);
}

/** Back to how the dev server starts, for tests. */
export function resetMadeUpCycles(stored?: number) {
  cycles = madeUpCycles(stored);
  states.clear();
}

const cycleActions: Pick<ReportsData, 'finalizeCycleFigures' | 'reopenCycleFigures' | 'setCycleComment' | 'editCycleDates'> = {
  finalizeCycleFigures: async (cycleId, placeId, cycleStart) => change(cycleId, placeId, (_, cycle) => {
    if (cycle.status === 'FINAL') throw refused('CYCLE_FINAL');
    if (!cycle.ended) throw refused('CYCLE_NOT_ENDED');
    // SRP's figures, reopened, are made final again as they are.
    if (cycle.figuresSource === 'SRP_IMPORT') return { status: 'FINAL', finalizedAt: now(), finalizedAutomatically: false };
    return { status: 'FINAL', figuresSource: 'COMPUTED', computedAt: now(), finalizedAt: now(), finalizedAutomatically: false };
  }, cycleStart),
  reopenCycleFigures: async (cycleId, placeId, reason) => change(cycleId, placeId, (_, cycle) => {
    if (cycle.status !== 'FINAL') throw refused('NOT_FINAL');
    if (!reason.trim()) throw refused('BAD_INPUT');
    return { status: 'PRELIMINARY', reopenedAt: now(), reopenReason: reason.trim() };
  }),
  setCycleComment: async (cycleId, placeId, text, cycleStart) => change(cycleId, placeId, (_, cycle) => {
    if (cycle.status === 'FINAL') throw refused('CYCLE_FINAL');
    return { comment: text?.trim() ? text : null, commentUpdatedAt: now() };
  }, cycleStart),
  editCycleDates: async (clusterId, start, end, cycleId, cycleStart) => {
    const place = byId(clusterId);
    if (!place || place.level !== 'CLUSTER') throw refused('NOT_FOUND');
    if (!(start < end) || end < MADE_UP_TODAY) throw refused('BAD_DATES');
    // No cycleId: the begun one not stored yet that starts on cycleStart; with no cycleStart, the one after the last
    // stored, begun or not. Stored with these dates.
    const c = cycleId !== null ? cycles.find(x => x.id === cycleId)
      : cycleStart !== null ? listed().find(x => x.id === null && x.start === cycleStart) : pending();
    if (!c) throw refused('NOT_FOUND');
    if (c.end < MADE_UP_TODAY) throw refused('CYCLE_ENDED');
    // One that has begun keeps its first day.
    if (begun(c) && start !== c.start) throw refused('BAD_DATES');
    const before = cycles.filter(x => x.start < c.start).at(-1);
    if (before && start <= before.end) throw refused('OVERLAP');
    const stored = store(c);
    // Only a cycle not begun, which has no state yet, may change its first day.
    cycles = cycles.map(x => (x.id === stored.id ? { ...x, start, end } : x));
    return cycleOf(cycles.find(x => x.id === stored.id)!, place);
  },
};

/** MADE_UP_SLOW_MS delays the made-up growth profile, as a slow cluster-notebook would (#29, the phone test). */
const slowGrowth = () => {
  const ms = Number(process.env.MADE_UP_SLOW_MS) || 0;
  return ms > 0 ? new Promise(resolve => setTimeout(resolve, ms)) : Promise.resolve();
};

export const madeUp: ReportsData = {
  getMe: async () => ME,
  getReportSummary: async (placeId) => {
    const place = PLACES.find(p => p.id === placeId);
    return place ? { keys: MADE_UP_KEYS, report: report(place) } : null;
  },
  getOpenablePlaces: async () => PLACES.filter(p => p.type !== 'SETTING').map(({ id, name, type }) => ({ id, name, type })),
  getClusterReport: async (clusterId) => {
    const cluster = byId(clusterId);
    return cluster?.level === 'CLUSTER' ? [cluster, ...below(cluster)].map(report) : [];
  },
  // Newest first, the begun cycle at the top whether stored or not, as cluster-notebook gives them (#803).
  getGrowthProfile: async (placeId) => {
    await slowGrowth();
    const place = byId(placeId);
    if (!place) return null;
    return { summary: { keys: MADE_UP_KEYS, report: report(place) }, cycles: listed().map(c => cycleOf(c, place)) };
  },
  ...cycleActions,
};

/** The made-up places, for tests. */
export const MADE_UP_PLACE_IDS = PLACES.map(p => p.id);
