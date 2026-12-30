/** The signed-in person, as cluster-notebook knows them; null when the sign-in is linked to no one. */
export interface Me { id: string; firstName: string | null; familyName: string | null; nickname: string | null }

/** Where a report's place sits. */
export type ReportLevel = 'CLUSTER' | 'LOCALITY' | 'NUCLEUS';
export type ReportFigureKind = 'NUMBER' | 'YES_NO' | 'TEXT';

/** One key of the report figures (cluster-notebook's reportFigureKeys): stable, never renamed. */
export interface ReportFigureKey {
  key: string;
  /** header, t1 .. t5 */
  table: string;
  /** SRP's three header rows: table group, item, measure ("" where empty). */
  label: string[];
  kind: ReportFigureKind;
  levels: ReportLevel[];
  doc: string;
}

/** One figure: ours, and SRP's beside it where cluster-notebook holds it. Null is "not recorded", never 0. */
export interface ReportFigure {
  key: string;
  kind: ReportFigureKind;
  number: number | null; yes: boolean | null; text: string | null;
  srpNumber: number | null; srpYes: boolean | null; srpText: string | null;
  srpReadAt: string | null;
}

/** A place of a report, with its id: one of `places` or `children`. */
export interface ReportPlace {
  id: string;
  name: string;
  level: ReportLevel;
  /** A nucleus's type ("Neighborhood": a Focus Neighbourhood); null for a cluster or locality. */
  nucleusType: string | null;
}

export interface ReportFigures {
  placeId: string;
  name: string;
  level: ReportLevel;
  nucleusType: string | null;
  /** Names from the cluster down to the place. */
  path: string[];
  /** The cluster, the locality where there is one, and the place itself, with their ids. */
  places: ReportPlace[];
  /** A cluster's localities then its nuclei; a locality's nuclei; none for a nucleus. Only those the caller may see. */
  children: ReportPlace[];
  /** Table 3's period; ages are taken on `end`. */
  start: string;
  end: string;
  computedAt: string;
  auxiliaryBoardMembers: string[];
  figures: ReportFigure[];
}

/** A place's summary: the figures, and the keys that say what each one is. */
export interface ReportSummary { keys: ReportFigureKey[]; report: ReportFigures }

/** A cluster or a locality the caller may open. */
export interface OpenablePlace { id: string; name: string; type: 'CLUSTER' | 'LOCALITY' | 'SETTING' }

export type CycleStatus = 'NONE' | 'PRELIMINARY' | 'FINAL';

/** One of a cluster's cycles, with one place's figures and comment for it (cluster-notebook #722). */
export interface ReportCycle {
  /** Null for the begun cycle while it isn't stored yet: cluster-notebook stores it on the first write (#803). */
  id: string | null;
  clusterId: string;
  placeId: string;
  start: string;
  end: string;
  /** Null while it isn't stored. */
  source: 'SRP_IMPORT' | 'HERE' | null;
  /** Its first day has come (New York date). The newest begun one is the current cycle (#803). */
  begun: boolean;
  /** Its last day is past: it may be finalized. */
  ended: boolean;
  /** A cycle made here is finalized by itself on this date if nobody did; null for an imported one. */
  finalByItselfOn: string | null;
  status: CycleStatus;
  figuresSource: 'COMPUTED' | 'SRP_IMPORT' | null;
  computedAt: string | null;
  finalizedAt: string | null;
  finalizedAutomatically: boolean;
  reopenedAt: string | null;
  reopenReason: string | null;
  /** Every key, in reportFigureKeys' order; empty while status is NONE. Worked out afresh on each read until final. */
  figures: ReportFigure[];
  comment: string | null;
  commentUpdatedAt: string | null;
  canFinalize: boolean;
  canReopen: boolean;
  canComment: boolean;
  canEditDates: boolean;
}

/** A place's growth profile: its summary (name, place, keys) and its cycles, newest first. */
export interface GrowthProfile { summary: ReportSummary; cycles: ReportCycle[] }

/** What the growth profile's buttons do; each answers cluster-notebook's updated cycle. */
export interface CycleActions {
  /** No cycleId: the begun cycle starting on cycleStart, not stored yet, which this stores. */
  finalizeCycleFigures(cycleId: string | null, placeId: string, cycleStart: string): Promise<ReportCycle>;
  reopenCycleFigures(cycleId: string, placeId: string, reason: string): Promise<ReportCycle>;
  /** No cycleId: the begun cycle starting on cycleStart, not stored yet, which this stores. */
  setCycleComment(cycleId: string | null, placeId: string, text: string | null, cycleStart: string): Promise<ReportCycle>;
  /**
   * No cycleId: the begun cycle starting on cycleStart, not stored yet, stored with these dates; with no cycleStart
   * either, the cluster's next cycle (a cluster's first is made this way).
   */
  editCycleDates(clusterId: string, start: string, end: string, cycleId: string | null, cycleStart: string | null): Promise<ReportCycle>;
}

/** What the app reads from cluster-notebook: the API (api.ts), or made-up data (madeUp.ts). */
export interface ReportsData extends CycleActions {
  getMe(): Promise<Me | null>;
  /** Null when the place is unknown or not the caller's to see. */
  getReportSummary(placeId: string): Promise<ReportSummary | null>;
  getOpenablePlaces(): Promise<OpenablePlace[]>;
  /** A cluster's file: the cluster's figures, then its localities', then its nuclei's. Empty for anything but a cluster. */
  getClusterReport(clusterId: string): Promise<ReportFigures[]>;
  /** Null when the place is unknown or not the caller's to see. */
  getGrowthProfile(placeId: string): Promise<GrowthProfile | null>;
}
