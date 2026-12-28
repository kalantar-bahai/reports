import type { Me, ReportsData } from './types';

// Made-up data for local development. Loaded only through index.ts when madeUpData() is on.
// Every id starts with "made-up-": scripts/check-build.mjs looks for that in builds.

const ME: Me = { id: 'made-up-sam', firstName: 'Sam', familyName: 'Placeholder', nickname: null };

export const madeUp: ReportsData = {
  getMe: async () => ME,
};
