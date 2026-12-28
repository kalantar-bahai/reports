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

interface MadeUpCycle { id: string; start: string; end: string; source: 'SRP_IMPORT' | 'HERE' }
const day = (d: Date) => d.toISOString().slice(0, 10);
/** Three months from the 1st of a month, to a month end. */
function cycleFrom(year: number, month: number): { start: string; end: string } {
  return { start: day(new Date(Date.UTC(year, month - 1, 1))), end: day(new Date(Date.UTC(year, month + 2, 0))) };
}
const addDays = (date: string, n: number) => day(new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000));

/** Quarters from November 2023 to the current one, November 2026 to January 2027. */
function madeUpCycles(): MadeUpCycle[] {
  return Array.from({ length: 13 }, (_, i) => {
    const { start, end } = cycleFrom(2023 + Math.floor((10 + i * 3) / 12), ((10 + i * 3) % 12) + 1);
    return { id: `made-up-cycle-${start}`, start, end, source: i < 9 ? 'SRP_IMPORT' : 'HERE' };
  });
}
let cycles = madeUpCycles();

/** The cycle after the last one stored, as cluster-notebook proposes it: from the day after, for three months. */
function nextCycle(): { start: string; end: string } {
  const after = addDays(cycles[cycles.length - 1].end, 1);
  return cycleFrom(Number(after.slice(0, 4)), Number(after.slice(5, 7)));
}

type CycleState = Pick<ReportCycle, 'status' | 'figuresSource' | 'computedAt' | 'finalizedAt' | 'finalizedAutomatically'
  | 'reopenedAt' | 'reopenReason' | 'comment' | 'commentUpdatedAt'> & { refreshes: number };
const states = new Map<string, CycleState>();

/** A cycle's state at a place when the dev server starts. */
function firstState(c: MadeUpCycle, place: MadeUpPlace): CycleState {
  const none: CycleState = { status: 'NONE', figuresSource: null, computedAt: null, finalizedAt: null, finalizedAutomatically: false,
    reopenedAt: null, reopenReason: null, comment: null, commentUpdatedAt: null, refreshes: 0 };
  const at = (date: string) => `${date}T19:05:00Z`;
  const final = (date: string, auto: boolean): CycleState =>
    ({ ...none, status: 'FINAL', figuresSource: 'COMPUTED', computedAt: at(date), finalizedAt: at(date), finalizedAutomatically: auto });
  const index = cycles.findIndex(x => x.id === c.id);
  // SRP's cycles are imported for the cluster only, never worked out below it.
  if (c.source === 'SRP_IMPORT') {
    return place.level === 'CLUSTER' ? { ...none, status: 'FINAL', figuresSource: 'SRP_IMPORT', finalizedAt: at('2026-12-20') } : none;
  }
  if (c.end >= MADE_UP_TODAY) {
    if (place.id === 'made-up-hamlet') return none;
    return { ...none, status: 'PRELIMINARY', figuresSource: 'COMPUTED', computedAt: at('2026-12-27'),
      comment: place.level === 'CLUSTER' ? 'Made-up comment in progress: more home visits planned.' : null,
      commentUpdatedAt: place.level === 'CLUSTER' ? at('2026-12-27') : null };
  }
  const last = index === cycles.length - 2;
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
  const id = `${c.id}|${place.id}`;
  if (!states.has(id)) states.set(id, firstState(c, place));
  return states.get(id)!;
}

function cycleOf(c: MadeUpCycle, place: MadeUpPlace): ReportCycle {
  const { refreshes, ...state } = stateOf(c, place);
  const ended = c.end < MADE_UP_TODAY;
  const final = state.status === 'FINAL';
  const imported = state.figuresSource === 'SRP_IMPORT';
  // Ours only: a cycle's figures carry no SRP side, but for the texts only SRP holds.
  // The cluster's milestone over time: 1 until 2025, then 2, then 3 from the current cycle.
  const milestone = c.start < '2025-01-01' ? 'Milestone 1' : c.end < MADE_UP_TODAY ? 'Milestone 2' : 'Milestone 3';
  const cycleFigures = state.status === 'NONE' ? [] : figures(place, `:${c.start}:${refreshes}`).map(f =>
    f.kind === 'TEXT' && SRP_TEXTS[f.key] ? f
      : { ...f, text: f.key === 'h.milestone' && f.text ? milestone : f.text, srpNumber: null, srpYes: null, srpText: null, srpReadAt: null });
  return {
    id: c.id, clusterId: PLACES[0].id, placeId: place.id, start: c.start, end: c.end, source: c.source, isNext: false, ended,
    finalByItselfOn: c.source === 'HERE' ? addDays(c.end, 10) : null, ...state, figures: cycleFigures,
    canRefresh: !final && !imported, canFinalize: ended && !final, canReopen: final, canComment: !final, canEditDates: !ended,
  };
}

function next(place: MadeUpPlace): ReportCycle {
  return {
    id: null, clusterId: PLACES[0].id, placeId: place.id, ...nextCycle(), source: null, isNext: true, ended: false, finalByItselfOn: null,
    status: 'NONE', figuresSource: null, computedAt: null, finalizedAt: null, finalizedAutomatically: false, reopenedAt: null,
    reopenReason: null, figures: [], comment: null, commentUpdatedAt: null,
    canRefresh: false, canFinalize: false, canReopen: false, canComment: false, canEditDates: true,
  };
}

/** cluster-notebook's refusal, as its API gives it. */
const refused = (code: string) => new ClusterNotebookCodedError(`made-up: ${code}`, code, code);

/** Changes a place's state for a cycle, as cluster-notebook's mutations do, and answers the cycle as it is then. */
function change(cycleId: string, placeId: string, update: (state: CycleState, cycle: ReportCycle) => Partial<CycleState>): ReportCycle {
  const c = cycles.find(x => x.id === cycleId);
  const place = byId(placeId);
  if (!c || !place) throw refused('NOT_FOUND');
  const state = stateOf(c, place);
  states.set(`${c.id}|${place.id}`, { ...state, ...update(state, cycleOf(c, place)) });
  return cycleOf(c, place);
}
const now = () => new Date().toISOString();

/** Back to how the dev server starts, for tests. */
export function resetMadeUpCycles() {
  cycles = madeUpCycles();
  states.clear();
}

const cycleActions: Pick<ReportsData, 'refreshCycleFigures' | 'finalizeCycleFigures' | 'reopenCycleFigures' | 'setCycleComment' | 'editCycleDates'> = {
  refreshCycleFigures: async (cycleId, placeId) => change(cycleId, placeId, (state, cycle) => {
    if (cycle.status === 'FINAL') throw refused('CYCLE_FINAL');
    if (cycle.figuresSource === 'SRP_IMPORT') throw refused('IMPORTED');
    return { status: 'PRELIMINARY', figuresSource: 'COMPUTED', computedAt: now(), refreshes: state.refreshes + 1 };
  }),
  finalizeCycleFigures: async (cycleId, placeId) => change(cycleId, placeId, (state, cycle) => {
    if (cycle.status === 'FINAL') throw refused('CYCLE_FINAL');
    if (!cycle.ended) throw refused('CYCLE_NOT_ENDED');
    // SRP's figures, reopened, are made final again as they are.
    if (cycle.figuresSource === 'SRP_IMPORT') return { status: 'FINAL', finalizedAt: now(), finalizedAutomatically: false };
    return { status: 'FINAL', figuresSource: 'COMPUTED', computedAt: now(), finalizedAt: now(), finalizedAutomatically: false,
      refreshes: state.refreshes + 1 };
  }),
  reopenCycleFigures: async (cycleId, placeId, reason) => change(cycleId, placeId, (_, cycle) => {
    if (cycle.status !== 'FINAL') throw refused('NOT_FINAL');
    if (!reason.trim()) throw refused('BAD_INPUT');
    return { status: 'PRELIMINARY', reopenedAt: now(), reopenReason: reason.trim() };
  }),
  setCycleComment: async (cycleId, placeId, text) => change(cycleId, placeId, (_, cycle) => {
    if (cycle.status === 'FINAL') throw refused('CYCLE_FINAL');
    return { comment: text?.trim() ? text : null, commentUpdatedAt: now() };
  }),
  editCycleDates: async (clusterId, start, end, cycleId) => {
    const place = byId(clusterId);
    if (!place || place.level !== 'CLUSTER') throw refused('NOT_FOUND');
    if (!(start < end) || end < MADE_UP_TODAY) throw refused('BAD_DATES');
    if (cycleId === null) {
      // The next cycle, stored once its dates are set.
      if (start <= cycles[cycles.length - 1].end) throw refused('OVERLAP');
      cycles = [...cycles, { id: `made-up-cycle-${start}`, start, end, source: 'HERE' }];
      return cycleOf(cycles[cycles.length - 1], place);
    }
    const i = cycles.findIndex(c => c.id === cycleId);
    if (i < 0) throw refused('NOT_FOUND');
    const c = cycles[i];
    if (c.end < MADE_UP_TODAY) throw refused('CYCLE_ENDED');
    // One that has begun keeps its first day.
    if (c.start <= MADE_UP_TODAY && start !== c.start) throw refused('BAD_DATES');
    if (i > 0 && start <= cycles[i - 1].end) throw refused('OVERLAP');
    cycles = cycles.map(x => (x.id === cycleId ? { ...x, start, end } : x));
    return cycleOf(cycles[i], place);
  },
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
  // Newest first, the next cycle at the top, as cluster-notebook gives them.
  getGrowthProfile: async (placeId) => {
    const place = byId(placeId);
    if (!place) return null;
    return { summary: { keys: MADE_UP_KEYS, report: report(place) }, cycles: [next(place), ...[...cycles].reverse().map(c => cycleOf(c, place))] };
  },
  ...cycleActions,
};

/** The made-up places, for tests. */
export const MADE_UP_PLACE_IDS = PLACES.map(p => p.id);
