import type { ReportFigureKey, ReportLevel } from '@/lib/clusterNotebook/types';
import type { TableId } from './summary';

// The reports a place has, as the side list names them (#13): each SRP table a report of its own, and the Summary of
// them all. Which apply at a level comes from cluster-notebook's keys, never from here.

export const REPORTS = [
  { id: 'summary', table: null },
  { id: 'institute', table: 't1' },
  { id: 'core-activities', table: 't2' },
  { id: 'expansion', table: 't3' },
  { id: 'population', table: 't4' },
  { id: 'community-development', table: 't5' },
  { id: 'concentric-circles', table: 'cc' },
] as const satisfies readonly { id: string; table: TableId | null }[];

export type ReportId = (typeof REPORTS)[number]['id'];
export type Report = (typeof REPORTS)[number];

export const reportOf = (id: string): Report | undefined => REPORTS.find(r => r.id === id);
export const reportHref = (placeId: string, report: ReportId | 'growth') => `/places/${encodeURIComponent(placeId)}/${report}`;

const ALL_LEVELS: ReportLevel[] = ['CLUSTER', 'LOCALITY', 'NUCLEUS'];

export interface ReportEntry {
  id: ReportId;
  /** It has figures at this place's level. */
  applies: boolean;
  /** The levels it has figures at, in order; every level for the Summary. */
  levels: ReportLevel[];
}

/**
 * The side list's current-figures reports for a place's level: a table's levels are those its keys list. A table with no
 * keys yet (Concentric Circles before cluster-notebook #738) is left out.
 */
export function reportEntries(keys: ReportFigureKey[], level: ReportLevel): ReportEntry[] {
  return REPORTS.flatMap((r): ReportEntry[] => {
    if (r.table === null) return [{ id: r.id, applies: true, levels: ALL_LEVELS }];
    const ofTable = keys.filter(k => k.table === r.table);
    if (ofTable.length === 0) return [];
    const levels = ALL_LEVELS.filter(l => ofTable.some(k => k.levels.includes(l)));
    return [{ id: r.id, applies: levels.includes(level), levels }];
  });
}

/** Each report's name in a file's name, in English as SRP's own files are: "Locality Summary – Training Institute – …". */
export const REPORT_TITLES: Record<ReportId, string> = {
  summary: 'Summary', institute: 'Training Institute', 'core-activities': 'Core Activities', expansion: 'Expansion',
  population: 'Bahá’í Population', 'community-development': 'Community Development', 'concentric-circles': 'Concentric Circles',
};
