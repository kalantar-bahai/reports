import { getReportSummary } from '@/lib/clusterNotebook';
import { failedDownload, xlsxResponse } from '@/lib/reports/download';
import { fileName, sheetOf, specFor, tableSpec } from '@/lib/reports/exports';
import { REPORT_TITLES, reportOf } from '@/lib/reports/reports';
import { isSignedIn } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * One report's Excel (#13): the Summary as summary.xlsx gives it, or one table in SRP's layout for the place's level,
 * its header columns and that table's. 404 where the place's layout has no such table.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; report: string }> }) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const { id, report: reportId } = await params;
  const which = reportOf(reportId);
  if (!which) return new Response(null, { status: 404 });
  let summary;
  try {
    summary = await getReportSummary(id);
  } catch (error) {
    return failedDownload(`${which.id}/download.xlsx`, error);
  }
  if (!summary) return new Response(null, { status: 404 });
  const level = specFor(summary.report);
  const spec = which.table === null ? level : tableSpec(level, which.table, REPORT_TITLES[which.id], summary.keys);
  if (!spec) return new Response(null, { status: 404 });
  return xlsxResponse([sheetOf(spec, [summary.report])], fileName(spec, summary.report));
}
