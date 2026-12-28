import { gql, request } from './request';
import type { Me, ReportsData } from './types';

/** cluster-notebook answered null: no such thing, or the caller may not see it. */
export class NotFoundError extends Error {}

const GET_ME = gql('GetMe', 'query GetMe { me { id firstName familyName nickname } }');

export const api: ReportsData = {
  getMe: async () => (await request<{ me: Me | null }>(GET_ME)).me,
};
