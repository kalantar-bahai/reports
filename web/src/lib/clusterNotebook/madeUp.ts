import { MADE_UP_KEYS } from './madeUpKeys';
import type { Me, OpenablePlace, ReportFigure, ReportFigures, ReportLevel, ReportsData } from './types';

// Made-up data for local development. Loaded only through index.ts when madeUpData() is on.
// Every id starts with "made-up-": scripts/check-build.mjs looks for that in builds.

const ME: Me = { id: 'made-up-sam', firstName: 'Sam', familyName: 'Placeholder', nickname: null };

interface MadeUpPlace { id: string; name: string; level: ReportLevel; path: string[]; type: OpenablePlace['type'] }
const PLACES: MadeUpPlace[] = [
  { id: 'made-up-cluster', name: 'Made-up Cluster', level: 'CLUSTER', path: ['Made-up Cluster'], type: 'CLUSTER' },
  { id: 'made-up-locality', name: 'Made-up Town', level: 'LOCALITY', path: ['Made-up Cluster', 'Made-up Town'], type: 'LOCALITY' },
  { id: 'made-up-nucleus', name: 'Made-up Neighbourhood', level: 'NUCLEUS', path: ['Made-up Cluster', 'Made-up Town', 'Made-up Neighbourhood'], type: 'SETTING' },
];

/** A small number that stays the same for a key and place, so the made-up screens don't change between loads. */
function seeded(text: string, size: number): number {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 100_003;
  return h % size;
}

const TEXTS: Record<string, string> = {
  'h.region': 'Made-up Region', 'h.national_community': 'Made-up Nation', 'h.milestone': 'Milestone 2',
};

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
    placeId: place.id, name: place.name, level: place.level, path: place.path,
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
};

/** The made-up places, for tests. */
export const MADE_UP_PLACE_IDS = PLACES.map(p => p.id);
