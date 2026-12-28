import { getGrowthProfile } from '@/lib/clusterNotebook';
import { failedDownload, xlsxResponse } from '@/lib/reports/download';
import { cyclesWithFigures, fileName, growthSheets, growthSpecFor } from '@/lib/reports/exports';
import { isSignedIn } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** A place's growth profile in SRP's layout (#18): sheets "Latest Cycle" and "All Cycles", our figures and each cycle's status. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const { id } = await params;
  let profile;
  try {
    profile = await getGrowthProfile(id);
  } catch (error) {
    return failedDownload('growth/download.xlsx', error);
  }
  if (!profile) return new Response(null, { status: 404 });
  const { report } = profile.summary;
  const spec = growthSpecFor(report);
  // Named for its latest cycle's last day, as a summary is for its own.
  const latest = cyclesWithFigures(profile.cycles).at(-1);
  return xlsxResponse(growthSheets(spec, report, profile.cycles), fileName(spec, { ...report, end: latest?.end ?? report.end }));
}
