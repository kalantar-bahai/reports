import { MADE_UP_KEYS } from './madeUpKeys';
import type { Me, OpenablePlace, ReportFigure, ReportFigures, ReportLevel, ReportPlace, ReportsData } from './types';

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
function figures(place: MadeUpPlace): ReportFigure[] {
  return MADE_UP_KEYS.map(k => {
    const s = seeded(`${place.id}:${k.key}`, 1000);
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
};

/** The made-up places, for tests. */
export const MADE_UP_PLACE_IDS = PLACES.map(p => p.id);
