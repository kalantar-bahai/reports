import { gql, request } from './request';
import type { Me, OpenablePlace, ReportCycle, ReportFigureKey, ReportFigures, ReportsData } from './types';

/** cluster-notebook answered null: no such thing, or the caller may not see it. */
export class NotFoundError extends Error {}

const GET_ME = gql('GetMe', 'query GetMe { me { id firstName familyName nickname } }');

const PLACE = 'id name level nucleusType';
const REPORT = `placeId name level nucleusType path places { ${PLACE} } children { ${PLACE} } start end computedAt auxiliaryBoardMembers
    figures { key kind number yes text srpNumber srpYes srpText srpReadAt }`;

// A place's summary figures and what each key is (cluster-notebook #721), in one request.
const REPORT_SUMMARY = gql('ReportSummary', `query ReportSummary($placeId: String!) {
  reportFigureKeys { key table label kind levels doc }
  reportFigures(placeId: $placeId) { ${REPORT} }
}`);

// A cluster's file (cluster-notebook #727): the cluster, its localities, then its nuclei, for one period.
const CLUSTER_REPORT = gql('ClusterReport', `query ClusterReport($clusterId: String!) {
  clusterReportFigures(clusterId: $clusterId) { ${REPORT} }
}`);

const FIGURE = 'key kind number yes text srpNumber srpYes srpText srpReadAt';
const CYCLE = `id clusterId placeId start end source isNext ended finalByItselfOn status figuresSource computedAt finalizedAt
  finalizedAutomatically reopenedAt reopenReason figures { ${FIGURE} } comment commentUpdatedAt
  canRefresh canFinalize canReopen canComment canEditDates`;

// A place's growth profile (cluster-notebook #722): what reportFigures gives for the place, and its cycles.
const GROWTH_PROFILE = gql('GrowthProfile', `query GrowthProfile($placeId: String!) {
  reportFigureKeys { key table label kind levels doc }
  reportFigures(placeId: $placeId) { ${REPORT} }
  reportCycles(placeId: $placeId) { ${CYCLE} }
}`);

const REFRESH = gql('RefreshCycleFigures', `mutation RefreshCycleFigures($cycleId: String!, $placeId: String!) {
  refreshCycleFigures(cycleId: $cycleId, placeId: $placeId) { ${CYCLE} }
}`);
const FINALIZE = gql('FinalizeCycleFigures', `mutation FinalizeCycleFigures($cycleId: String!, $placeId: String!) {
  finalizeCycleFigures(cycleId: $cycleId, placeId: $placeId) { ${CYCLE} }
}`);
const REOPEN = gql('ReopenCycleFigures', `mutation ReopenCycleFigures($cycleId: String!, $placeId: String!, $reason: String!) {
  reopenCycleFigures(cycleId: $cycleId, placeId: $placeId, reason: $reason) { ${CYCLE} }
}`);
const COMMENT = gql('SetCycleComment', `mutation SetCycleComment($cycleId: String!, $placeId: String!, $text: String) {
  setCycleComment(cycleId: $cycleId, placeId: $placeId, text: $text) { ${CYCLE} }
}`);
const EDIT_DATES = gql('EditCycleDates', `mutation EditCycleDates($clusterId: String!, $start: Date!, $end: Date!, $cycleId: String) {
  editCycleDates(clusterId: $clusterId, start: $start, end: $end, cycleId: $cycleId) { ${CYCLE} }
}`);

const OPENABLE_PLACES = gql('OpenablePlaces', 'query OpenablePlaces { openablePlaces { id name type } }');

export const api: ReportsData = {
  getMe: async () => (await request<{ me: Me | null }>(GET_ME)).me,

  getReportSummary: async (placeId) => {
    const data = await request<{ reportFigureKeys: ReportFigureKey[]; reportFigures: ReportFigures | null }>(REPORT_SUMMARY, { placeId });
    return data.reportFigures ? { keys: data.reportFigureKeys, report: data.reportFigures } : null;
  },

  getOpenablePlaces: async () => (await request<{ openablePlaces: OpenablePlace[] }>(OPENABLE_PLACES)).openablePlaces,

  getClusterReport: async (clusterId) =>
    (await request<{ clusterReportFigures: ReportFigures[] }>(CLUSTER_REPORT, { clusterId })).clusterReportFigures,

  getGrowthProfile: async (placeId) => {
    const data = await request<{ reportFigureKeys: ReportFigureKey[]; reportFigures: ReportFigures | null; reportCycles: ReportCycle[] }>(
      GROWTH_PROFILE, { placeId });
    return data.reportFigures ? { summary: { keys: data.reportFigureKeys, report: data.reportFigures }, cycles: data.reportCycles } : null;
  },

  refreshCycleFigures: async (cycleId, placeId) =>
    (await request<{ refreshCycleFigures: ReportCycle[] }>(REFRESH, { cycleId, placeId })).refreshCycleFigures[0],
  finalizeCycleFigures: async (cycleId, placeId) =>
    (await request<{ finalizeCycleFigures: ReportCycle }>(FINALIZE, { cycleId, placeId })).finalizeCycleFigures,
  reopenCycleFigures: async (cycleId, placeId, reason) =>
    (await request<{ reopenCycleFigures: ReportCycle }>(REOPEN, { cycleId, placeId, reason })).reopenCycleFigures,
  setCycleComment: async (cycleId, placeId, text) =>
    (await request<{ setCycleComment: ReportCycle }>(COMMENT, { cycleId, placeId, text })).setCycleComment,
  editCycleDates: async (clusterId, start, end, cycleId) =>
    (await request<{ editCycleDates: ReportCycle }>(EDIT_DATES, { clusterId, start, end, cycleId })).editCycleDates,
};
