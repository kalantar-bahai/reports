import 'server-only';
import { madeUpData } from '../madeUpSwitch';
import { api } from './api';
import type { Me, ReportsData } from './types';

// The cluster-notebook client: import from '@/lib/clusterNotebook'. Screens only use these functions.
// Report figures are computed by cluster-notebook; this app only shows, formats and exports them.

async function source(): Promise<ReportsData> {
  // NODE_ENV is spelled out here so that `next build` drops the import, and with it the made-up data.
  if (process.env.NODE_ENV !== 'production') {
    if (madeUpData()) return (await import('./madeUp')).madeUp;
  }
  return api;
}

export const getMe = async () => (await source()).getMe();
export const getReportSummary = async (placeId: string) => (await source()).getReportSummary(placeId);
export const getOpenablePlaces = async () => (await source()).getOpenablePlaces();
export const getClusterReport = async (clusterId: string) => (await source()).getClusterReport(clusterId);

/** How to address the person: nickname, else first name, else family name. */
export function displayName(me: Me): string {
  return me.nickname || me.firstName || me.familyName || '';
}

export { ClusterNotebookForbiddenError, ClusterNotebookCodedError } from './request';
export { NotFoundError } from './api';
export type * from './types';
