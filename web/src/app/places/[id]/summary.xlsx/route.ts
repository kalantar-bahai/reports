import { getReportSummary } from '@/lib/clusterNotebook';
import { failedDownload, xlsxResponse } from '@/lib/reports/download';
import { fileName, sheetOf, specFor } from '@/lib/reports/exports';
import { isSignedIn } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** A place's summary in SRP's export layout for its level: one row, our figures only (#6). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const { id } = await params;
  let summary;
  try {
    summary = await getReportSummary(id);
  } catch (error) {
    return failedDownload('summary.xlsx', error);
  }
  if (!summary) return new Response(null, { status: 404 });
  const spec = specFor(summary.report);
  return xlsxResponse([sheetOf(spec, [summary.report])], fileName(spec, summary.report));
}
