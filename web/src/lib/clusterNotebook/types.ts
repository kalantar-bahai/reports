/** The signed-in person, as cluster-notebook knows them; null when the sign-in is linked to no one. */
export interface Me { id: string; firstName: string | null; familyName: string | null; nickname: string | null }

/** What the app reads from cluster-notebook: the API (api.ts), or made-up data (madeUp.ts). */
export interface ReportsData {
  getMe(): Promise<Me | null>;
}
