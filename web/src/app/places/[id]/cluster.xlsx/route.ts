import { getClusterReport } from '@/lib/clusterNotebook';
import { failedDownload, xlsxResponse } from '@/lib/reports/download';
import { CLUSTER_FILE, clusterSheets, fileName } from '@/lib/reports/exports';
import { isSignedIn } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * A cluster and every place in it that the caller may see, one sheet per SRP layout (#6). 404 for anything but a
 * cluster the caller may open: cluster-notebook then gives no cluster first.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const { id } = await params;
  let reports;
  try {
    reports = await getClusterReport(id);
  } catch (error) {
    return failedDownload('cluster.xlsx', error);
  }
  const [cluster] = reports;
  if (cluster?.level !== 'CLUSTER' || cluster.placeId !== id) return new Response(null, { status: 404 });
  return xlsxResponse(clusterSheets(reports), fileName(CLUSTER_FILE, cluster));
}
