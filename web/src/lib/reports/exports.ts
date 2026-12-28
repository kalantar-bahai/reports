import type { ReportCycle, ReportFigures } from '@/lib/clusterNotebook/types';
import type { HeaderCell, SheetSpec, Value } from '@/lib/excel';
import type { ReportFigureKey } from '@/lib/clusterNotebook/types';
import { SRP_ONLY_TEXTS, type TableId } from './summary';

// SRP's Cluster, Locality and Focus Neighbourhood Summary exports, column for column: SRP's own header texts, its three
// header rows and merges, then one row per place with our figures (cluster-notebook's reportFigures keys). Nothing is
// worked out here. The test checks every header text and merge against SRP's sample files.

/** What a column holds: a figure by its key, or one of the report's own facts. */
type Source = { key: string } | 'name' | 'cluster' | 'locality' | 'dateAsOf'
  // A growth profile's: the cycle's dates and status, and SRP's columns cluster-notebook holds nothing for.
  | 'start' | 'end' | 'status' | 'empty';

/** A column with its header down all three rows (Cluster, Region, ...). */
interface Field { kind: 'field'; text: string; source: Source }
/** A table whose title covers rows 1-2, with one column per item in row 3 (Tables 1, 3, 4 and 5). */
interface Group { kind: 'group'; table: TableId; title: string; items: { text: string; key: string }[] }
/**
 * A table whose title is in row 1, each item in row 2 over its measures in row 3: Table 2 (an activity over No., Att.
 * and Friends of the Faith) and the concentric circles (a circle over Estimate and Named).
 */
interface Nested { kind: 'nested'; table: TableId; title: string; groups: { text: string; cols: { text: string; key: string }[] }[] }
/** A table whose title is in row 1, each item covering rows 2-3 below it: every table of SRP's growth profile but Table 2. */
interface Items { kind: 'items'; table: TableId; title: string; items: { text: string; key: string }[] }
type Block = Field | Group | Nested | Items;

export interface ExportSpec { title: string; sheet: string; blocks: Block[] }

const field = (text: string, source: Source): Field => ({ kind: 'field', text, source });
const key = (k: string) => ({ key: k });
const group = (table: TableId, title: string, items: [string, string][]): Group =>
  ({ kind: 'group', table, title, items: items.map(([text, k]) => ({ text, key: k })) });

const TABLE_1 = group('t1', 'Table 1: Youth and Adults Who Have Completed Courses of the Training Institute', [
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
const activities = (groups: (keyof typeof ACTIVITY)[]): Nested => ({
  kind: 'nested', table: 't2', title: 'Table 2: Core Activities',
  groups: groups.map(g => ({ text: ACTIVITY[g].text, cols: MEASURES.map(([text, m]) => ({ text, key: `${ACTIVITY[g].prefix}.${m}` })) })),
});

const TABLE_4 = group('t4', 'Table 4: Bahá’í Population', [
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
    group('t3', 'Table 3: Expansion during the Last Three Months', [
      ['Children and Junior Youth Registered', 't3.children_jy_registered'],
      ['Youth and Adults Enrolled', 't3.youth_adults_enrolled'],
      ['Newly Enrolled Believers in Institute Process', 't3.new_believers_in_institute'],
    ]),
    TABLE_4,
    group('t5', 'Table 5: Community Development', [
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
    group('t5', 'Table 5: Community Development', [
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
    if (b.kind === 'items') return b.items.map(i => ({ header: [b.title, i.text, i.text], source: key(i.key) }));
    return b.groups.flatMap(g => g.cols.map((c): Column => ({ header: [b.title, g.text, c.text], source: key(c.key) })));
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
    } else if (b.kind === 'items') {
      rows[0].push({ text: b.title, cols: b.items.length });
      rows[1].push(...b.items.map(i => ({ text: i.text, rows: 2 })));
    } else {
      rows[0].push({ text: b.title, cols: b.groups.reduce((n, g) => n + g.cols.length, 0) });
      rows[1].push(...b.groups.map(g => ({ text: g.text, cols: g.cols.length })));
      rows[2].push(...b.groups.flatMap(g => g.cols.map(c => ({ text: c.text }))));
    }
  }
  return rows;
}

/** The cluster's or the locality's name for a report's place: from `places`, cluster down; null where there is none. */
function placeName(report: ReportFigures, which: 'cluster' | 'locality'): string | null {
  return report.places.find(p => p.level === (which === 'cluster' ? 'CLUSTER' : 'LOCALITY'))?.name ?? null;
}


const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * One place's row: numbers as numbers, yes/no as SRP writes it, the date as a date, nothing recorded as an empty cell.
 * With a cycle, a growth profile's row: that cycle's dates, status and figures; where the place is (Region, National
 * Community) still from the place's report, as only SRP holds it.
 */
export function rowOf(spec: ExportSpec, report: ReportFigures, cycle?: ReportCycle): Value[] {
  const byKey = new Map(report.figures.map(f => [f.key, f]));
  const cycleByKey = new Map(cycle?.figures.map(f => [f.key, f]));
  return columns(spec).map(({ source }): Value => {
    if (source === 'name') return report.name;
    if (source === 'cluster' || source === 'locality') return placeName(report, source);
    if (source === 'dateAsOf') return asDate(report.end);
    if (source === 'empty') return null;
    if (source === 'start' || source === 'end') return cycle ? asDate(cycle[source]) : null;
    if (source === 'status') return cycle ? statusText(cycle) : null;
    const f = cycle && !SRP_ONLY_TEXTS.has(source.key) ? cycleByKey.get(source.key) : byKey.get(source.key);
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

/**
 * One report's file (#13): the level's SRP layout cut to its header columns and that table's block, SRP's texts and
 * merges kept. The concentric circles, ours alone, get the nucleus layout's header columns and a block built from
 * cluster-notebook's keys: a circle over its Estimate and Named (owner, Reports Q20). Null where the layout has no such
 * table (Table 3 below a cluster) or the keys none (the circles before cluster-notebook #738).
 */
export function tableSpec(spec: ExportSpec, table: TableId, title: string, keys: ReportFigureKey[]): ExportSpec | null {
  const fields = spec.blocks.filter(b => b.kind === 'field');
  const block = table === 'cc' ? circlesBlock(keys) : spec.blocks.find(b => b.kind !== 'field' && b.table === table);
  if (!block || (table === 'cc' && spec !== FOCUS_NEIGHBOURHOOD_SUMMARY && spec !== NUCLEUS_SUMMARY)) return null;
  return { title: `${spec.title} – ${title}`, sheet: spec.sheet, blocks: [...fields, block] };
}

function circlesBlock(keys: ReportFigureKey[]): Nested | null {
  const circles = keys.filter(k => k.table === 'cc');
  if (circles.length === 0) return null;
  const groups = new Map<string, { text: string; key: string }[]>();
  for (const k of circles) {
    if (!groups.has(k.label[1])) groups.set(k.label[1], []);
    groups.get(k.label[1])!.push({ text: k.label[2], key: k.key });
  }
  return { kind: 'nested', table: 'cc', title: circles[0].label[0], groups: [...groups].map(([text, cols]) => ({ text, cols })) };
}

// SRP's Cluster Growth Profile (#18): a row per cycle, in sheets "Latest Cycle" and "All Cycles", SRP's headers and
// merges, then one column of ours, the cycle's status. A locality or a nucleus gets the same layout with its own place
// columns (as its summary) and only the tables and items SRP shows at its level.

const STATUS = field('Status', 'status');
const DATES = [field('Start Date', 'start'), field('End Date', 'end')];
const items = (table: TableId, title: string, list: [string, string][]): Items =>
  ({ kind: 'items', table, title, items: list.map(([text, k]) => ({ text, key: k })) });
/** A summary table, in the growth profile's shape: its items under its title, not beside it. */
const asItems = (b: Group): Items => items(b.table, b.title, b.items.map(i => [i.text, i.key]));
const growthTable5 = (spec: ExportSpec) => asItems(spec.blocks.find((b): b is Group => b.kind === 'group' && b.table === 't5')!);

export const CLUSTER_GROWTH: ExportSpec = {
  title: 'Cluster Growth Profile', sheet: 'All Cycles',
  blocks: [
    field('Cluster', 'name'), field('Group of Clusters', 'empty'), field('Subregion', 'empty'), REGION,
    field('Group of Regions', 'empty'), NATIONAL, field('Milestone Passed', key('h.milestone')), ...DATES,
    asItems(TABLE_1),
    activities(['dg', 'cc', 'jyg', 'sc', 'educational', 'core']),
    items('t3', 'Table 3: Expansion during Cycles of Activities', [
      ['Participants in Exp. Phase', 't3.expansion_participants'],
      ['Children and Junior Youth Registered', 't3.children_jy_registered'],
      ['Youth and Adults Enrolled', 't3.youth_adults_enrolled'],
      ['Newly Enrolled Believers in Institute Process', 't3.new_believers_in_institute'],
    ]),
    asItems(TABLE_4),
    // SRP's growth profile has no "No. of Loc. With Home Visits".
    { ...growthTable5(CLUSTER_SUMMARY), items: growthTable5(CLUSTER_SUMMARY).items.filter(i => i.key !== 't5.localities_home_visits') },
    STATUS,
  ],
};

export const LOCALITY_GROWTH: ExportSpec = {
  title: 'Locality Growth Profile', sheet: 'All Cycles',
  blocks: [
    ...LOCALITY_SUMMARY.blocks.filter(b => b.kind === 'field' && b.source !== 'dateAsOf'), ...DATES,
    asItems(TABLE_1),
    activities(['dg', 'cc', 'jyg', 'sc', 'educational', 'core']),
    asItems(TABLE_4),
    growthTable5(LOCALITY_SUMMARY),
    STATUS,
  ],
};

const nucleusGrowth = (summary: ExportSpec, title: string): ExportSpec => ({
  title, sheet: 'All Cycles',
  blocks: [
    ...summary.blocks.filter(b => b.kind === 'field' && b.source !== 'dateAsOf'), ...DATES,
    asItems(TABLE_1),
    activities(['cc', 'jyg', 'sc', 'educational']),
    asItems(TABLE_4),
    STATUS,
  ],
});
export const FOCUS_NEIGHBOURHOOD_GROWTH = nucleusGrowth(FOCUS_NEIGHBOURHOOD_SUMMARY, 'Focus Neighbourhood Growth Profile');
export const NUCLEUS_GROWTH = nucleusGrowth(NUCLEUS_SUMMARY, 'Nucleus Growth Profile');

/** The growth profile's layout for a report's place, as specFor picks the summary's. */
export function growthSpecFor(report: Pick<ReportFigures, 'level' | 'nucleusType'>): ExportSpec {
  const summary = specFor(report);
  return summary === CLUSTER_SUMMARY ? CLUSTER_GROWTH : summary === LOCALITY_SUMMARY ? LOCALITY_GROWTH
    : summary === FOCUS_NEIGHBOURHOOD_SUMMARY ? FOCUS_NEIGHBOURHOOD_GROWTH : NUCLEUS_GROWTH;
}

/** The Status column: final or preliminary, and how it became final. English, as the file's other texts. */
export function statusText(cycle: ReportCycle): string {
  if (cycle.status !== 'FINAL') return 'Preliminary';
  if (cycle.figuresSource === 'SRP_IMPORT') return 'Final (from SRP)';
  return cycle.finalizedAutomatically ? 'Final (by itself)' : 'Final';
}

/** The cycles a growth profile file holds: those with figures, oldest first, as SRP's All Cycles. */
export const cyclesWithFigures = (cycles: ReportCycle[]) =>
  cycles.filter(c => !c.isNext && c.status !== 'NONE').sort((a, b) => a.start.localeCompare(b.start));

/** A growth profile's file: "Latest Cycle" (the newest cycle with figures) and "All Cycles". */
export function growthSheets(spec: ExportSpec, report: ReportFigures, cycles: ReportCycle[]): SheetSpec[] {
  const rows = cyclesWithFigures(cycles).map(c => rowOf(spec, report, c));
  return [
    { name: 'Latest Cycle', header: headerRows(spec), rows: rows.slice(-1) },
    { name: 'All Cycles', header: headerRows(spec), rows },
  ];
}

/** Each table's title in a growth profile layout, as SRP's growth profile writes it. */
export const growthTitles = (spec: ExportSpec): Partial<Record<TableId, string>> =>
  Object.fromEntries(spec.blocks.flatMap(b => (b.kind === 'field' ? [] : [[b.table, b.title]])));
