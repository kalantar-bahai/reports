import { gql, request } from './request';
import type { Me, OpenablePlace, ReportFigureKey, ReportFigures, ReportsData } from './types';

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
};
