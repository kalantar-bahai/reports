import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { madeUpData } from './madeUpSwitch';

/**
 * Whether Clerk has a session token to send cluster-notebook. request() sends without one (anonymously), and
 * cluster-notebook then answers as for someone signed out: no `me`, no places. Pages ask first, so that a missing
 * token is shown as "sign in again", not as an unlinked sign-in.
 */
export async function hasSessionToken(): Promise<boolean> {
  if (madeUpData()) return true;
  const { getToken } = await auth();
  return Boolean(await getToken());
}
