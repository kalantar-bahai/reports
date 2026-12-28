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

/** What the app reads from cluster-notebook: the API (api.ts), or made-up data (madeUp.ts). */
export interface ReportsData {
  getMe(): Promise<Me | null>;
  /** Null when the place is unknown or not the caller's to see. */
  getReportSummary(placeId: string): Promise<ReportSummary | null>;
  getOpenablePlaces(): Promise<OpenablePlace[]>;
  /** A cluster's file: the cluster's figures, then its localities', then its nuclei's. Empty for anything but a cluster. */
  getClusterReport(clusterId: string): Promise<ReportFigures[]>;
}
