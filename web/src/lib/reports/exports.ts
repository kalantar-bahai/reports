import type { ReportFigures } from '@/lib/clusterNotebook/types';
import type { HeaderCell, SheetSpec, Value } from '@/lib/excel';

// SRP's Cluster, Locality and Focus Neighbourhood Summary exports, column for column: SRP's own header texts, its three
// header rows and merges, then one row per place with our figures (cluster-notebook's reportFigures keys). Nothing is
// worked out here. The test checks every header text and merge against SRP's sample files.

/** What a column holds: a figure by its key, or one of the report's own facts. */
type Source = { key: string } | 'name' | 'cluster' | 'locality' | 'dateAsOf';

/** A column with its header down all three rows (Cluster, Region, ...). */
interface Field { kind: 'field'; text: string; source: Source }
/** A table whose title covers rows 1-2, with one column per item in row 3 (Tables 1, 3, 4 and 5). */
interface Group { kind: 'group'; title: string; items: { text: string; key: string }[] }
/** Table 2: its title in row 1, each activity in row 2 over its three measures in row 3. */
interface Activities { kind: 'activities'; title: string; groups: { text: string; prefix: string }[] }
type Block = Field | Group | Activities;

export interface ExportSpec { title: string; sheet: string; blocks: Block[] }

const field = (text: string, source: Source): Field => ({ kind: 'field', text, source });
const key = (k: string) => ({ key: k });
const group = (title: string, items: [string, string][]): Group => ({ kind: 'group', title, items: items.map(([text, k]) => ({ text, key: k })) });

const TABLE_1 = group('Table 1: Youth and Adults Who Have Completed Courses of the Training Institute', [
  ['Book 1', 't1.book_1'], ['Book 2', 't1.book_2'],
  ...[1, 2, 3, 4, 5].map((g): [string, string] => [`Book 3 (G${g})`, `t1.book_3_g${g}`]),
  ['Book 4', 't1.book_4'], ['Book 5', 't1.book_5'],
  ...[1, 2, 3].map((b): [string, string] => [`Book 5 BR${b}`, `t1.book_5_br${b}`]),
  ['Book 6', 't1.book_6'], ['Book 7', 't1.book_7'],
  ...[1, 2].map((b): [string, string] => [`Book 7 BR${b}`, `t1.book_7_br${b}`]),
  ...[8, 9, 10, 11, 12, 13, 14].flatMap(book => [1, 2, 3].map((u): [string, string] => [`Book ${book} (U${u})`, `t1.book_${book}_u${u}`])),
]);

const ACTIVITY = {
  dg: { text: 'Devotional Meetings', prefix: 't2.dg' },
  cc: { text: "Children's Classes", prefix: 't2.cc' },
  jyg: { text: 'Junior Youth Groups', prefix: 't2.jyg' },
  sc: { text: 'Study Circles', prefix: 't2.sc' },
  educational: { text: 'Total Educational Activities', prefix: 't2.educational' },
  core: { text: 'Total Core Activities', prefix: 't2.core' },
};
const MEASURES: [string, string][] = [['No.', 'number'], ['Att.', 'attendance'], ['Friends of the Faith', 'fof']];
const activities = (groups: (keyof typeof ACTIVITY)[]): Activities => ({ kind: 'activities', title: 'Table 2: Core Activities', groups: groups.map(g => ACTIVITY[g]) });

const TABLE_4 = group('Table 4: Bahá’í Population', [
  ['Children', 't4.children'], ['Junior Youth', 't4.junior_youth'], ['Youth', 't4.youth'],
  ['Adult Men', 't4.adult_men'], ['Adult Women', 't4.adult_women'], ['Total Believers', 't4.total'],
]);

const REGION = field('Region', key('h.region'));
const NATIONAL = field('National Community', key('h.national_community'));
const DATE_AS_OF = field('Date as of', 'dateAsOf');

export const CLUSTER_SUMMARY: ExportSpec = {
  title: 'Cluster Summary', sheet: 'Cluster Summary',
  blocks: [
    field('Cluster', 'name'), REGION, NATIONAL,
    field('Stage of Development', key('h.milestone')),
    field('No. of Institute Coordinators', key('h.coordinators')),
    field('No. of Loc. >= 1 Believers', key('h.localities_with_believers')),
    field('No. of LSAs', key('h.lsas')),
    DATE_AS_OF,
    TABLE_1,
    activities(['dg', 'cc', 'jyg', 'sc', 'educational', 'core']),
    group('Table 3: Expansion during the Last Three Months', [
      ['Children and Junior Youth Registered', 't3.children_jy_registered'],
      ['Youth and Adults Enrolled', 't3.youth_adults_enrolled'],
      ['Newly Enrolled Believers in Institute Process', 't3.new_believers_in_institute'],
    ]),
    TABLE_4,
    group('Table 5: Community Development', [
      ['No. of Loc. With Home Visits', 't5.localities_home_visits'],
      ['No. of Homes Visited for Deepening', 't5.homes_visited'],
      ['No. of Loc. With 19 Day Feast', 't5.localities_feast'],
      ['Att. at 19 Day Feast', 't5.feast_attendance'],
      ['No. of Loc. With Holy Days', 't5.localities_holy_days'],
      ['Att. at Holy Days', 't5.holy_day_attendance'],
    ]),
  ],
};

export const LOCALITY_SUMMARY: ExportSpec = {
  title: 'Locality Summary', sheet: 'Locality Summary',
  blocks: [
    field('Locality', 'name'), field('Cluster', 'cluster'), REGION, NATIONAL, DATE_AS_OF,
    TABLE_1,
    activities(['dg', 'cc', 'jyg', 'sc', 'educational', 'core']),
    TABLE_4,
    group('Table 5: Community Development', [
      ['Has Home Visits', 't5.has_home_visits'],
      ['No. of Homes Visited for Deepening', 't5.homes_visited'],
      ['Has 19 Day Feast', 't5.has_feast'],
      ['Att. at 19 Day Feast', 't5.feast_attendance'],
      ['Has Holy Days', 't5.has_holy_days'],
      ['Att. at Holy Days', 't5.holy_day_attendance'],
    ]),
  ],
};

const nucleusSpec = (first: string, title: string): ExportSpec => ({
  title, sheet: title,
  blocks: [
    field(first, 'name'), field('Locality', 'locality'), field('Cluster', 'cluster'), REGION, NATIONAL, DATE_AS_OF,
    TABLE_1,
    activities(['cc', 'jyg', 'sc', 'educational']),
    TABLE_4,
  ],
});

export const FOCUS_NEIGHBOURHOOD_SUMMARY = nucleusSpec('Focus Neighbourhood', 'Focus Neighbourhood Summary');
/** A nucleus that isn't a focus neighbourhood: the same layout under "Nucleus" (owner, reports#6). */
export const NUCLEUS_SUMMARY = nucleusSpec('Nucleus', 'Nucleus Summary');

/** cluster-notebook's nucleus type for a Focus Neighbourhood (Nucleus.nucleusType). */
export const FOCUS_NEIGHBOURHOOD_TYPE = 'Neighborhood';

/** The export for a report's place: by its level, and for a nucleus whether it is a focus neighbourhood. */
export function specFor(report: Pick<ReportFigures, 'level' | 'nucleusType'>): ExportSpec {
  if (report.level === 'CLUSTER') return CLUSTER_SUMMARY;
  if (report.level === 'LOCALITY') return LOCALITY_SUMMARY;
  return report.nucleusType === FOCUS_NEIGHBOURHOOD_TYPE ? FOCUS_NEIGHBOURHOOD_SUMMARY : NUCLEUS_SUMMARY;
}

interface Column { header: [string, string, string]; source: Source }

/** Every column in order, with its header texts in rows 1-3 (a merged cell's text repeated, as SRP's sample lists them). */
export function columns(spec: ExportSpec): Column[] {
  return spec.blocks.flatMap((b): Column[] => {
    if (b.kind === 'field') return [{ header: [b.text, b.text, b.text], source: b.source }];
    if (b.kind === 'group') return b.items.map(i => ({ header: [b.title, b.title, i.text], source: key(i.key) }));
    return b.groups.flatMap(g => MEASURES.map(([text, m]): Column => ({ header: [b.title, g.text, text], source: key(`${g.prefix}.${m}`) })));
  });
}

/** The three header rows, with their merges, as lib/excel takes them. */
export function headerRows(spec: ExportSpec): HeaderCell[][] {
  const rows: HeaderCell[][] = [[], [], []];
  for (const b of spec.blocks) {
    if (b.kind === 'field') rows[0].push({ text: b.text, rows: 3 });
    else if (b.kind === 'group') {
      rows[0].push({ text: b.title, cols: b.items.length, rows: 2 });
      rows[2].push(...b.items.map(i => ({ text: i.text })));
    } else {
      rows[0].push({ text: b.title, cols: b.groups.length * MEASURES.length });
      rows[1].push(...b.groups.map(g => ({ text: g.text, cols: MEASURES.length })));
      rows[2].push(...b.groups.flatMap(() => MEASURES.map(([text]) => ({ text }))));
    }
  }
  return rows;
}

/** The cluster's or the locality's name for a report's place: from `places`, cluster down; null where there is none. */
function placeName(report: ReportFigures, which: 'cluster' | 'locality'): string | null {
  return report.places.find(p => p.level === (which === 'cluster' ? 'CLUSTER' : 'LOCALITY'))?.name ?? null;
}

/**
 * Header texts SRP is the only source of: cluster-notebook never holds its own, so it gives SRP's (srpText, #727). They
 * name where a place is, not a figure, so the file shows SRP's. Every figure is ours only.
 */
const SRP_ONLY_TEXTS = new Set(['h.region', 'h.national_community']);

/** One place's row: numbers as numbers, yes/no as SRP writes it, the date as a date, nothing recorded as an empty cell. */
export function rowOf(spec: ExportSpec, report: ReportFigures): Value[] {
  const byKey = new Map(report.figures.map(f => [f.key, f]));
  return columns(spec).map(({ source }): Value => {
    if (source === 'name') return report.name;
    if (source === 'cluster' || source === 'locality') return placeName(report, source);
    if (source === 'dateAsOf') return new Date(`${report.end}T00:00:00Z`);
    const f = byKey.get(source.key);
    if (!f) return null;
    if (f.kind === 'YES_NO') return f.yes === null ? null : f.yes ? 'Yes' : 'No';
    if (f.kind === 'TEXT') return SRP_ONLY_TEXTS.has(f.key) ? f.srpText : f.text;
    return f.number;
  });
}

/** The sheet for one or more places of the same level. */
export function sheetOf(spec: ExportSpec, reports: ReportFigures[]): SheetSpec {
  return { name: spec.sheet, header: headerRows(spec), rows: reports.map(r => rowOf(spec, r)) };
}

/** "Locality Summary – <place> – 2026-12-27.xlsx", the place's name made safe for a file name. */
export function fileName(spec: Pick<ExportSpec, 'title'>, report: ReportFigures): string {
  const place = report.name.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '') || 'place';
  return `${spec.title} – ${place.slice(0, 80)} – ${report.end}.xlsx`;
}

/** The cluster file's name: as a summary's, for the cluster and every place in it. */
export const CLUSTER_FILE = { title: 'Cluster Summary with All Places' };

/**
 * A cluster's file (owner, reports#6): one sheet per layout, Cluster, Locality and Focus Neighbourhood Summary, each a
 * row per place in cluster-notebook's order, and Nucleus Summary only when there are other nuclei.
 */
export function clusterSheets(reports: ReportFigures[]): SheetSpec[] {
  const sheets = [CLUSTER_SUMMARY, LOCALITY_SUMMARY, FOCUS_NEIGHBOURHOOD_SUMMARY, NUCLEUS_SUMMARY]
    .map(spec => sheetOf(spec, reports.filter(r => specFor(r) === spec)));
  return sheets.filter(sheet => sheet.name !== NUCLEUS_SUMMARY.sheet || sheet.rows.length > 0);
}
