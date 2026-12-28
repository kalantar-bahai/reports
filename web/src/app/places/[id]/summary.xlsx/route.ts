import { getReportSummary } from '@/lib/clusterNotebook';
import { writeWorkbook } from '@/lib/excel';
import { fileName, sheetOf, specFor } from '@/lib/reports/exports';
import { problemOf } from '@/lib/problem';
import { isSignedIn } from '@/lib/session';

export const dynamic = 'force-dynamic';

const STATUS = { forbidden: 403, notFound: 404, noPage: 404, failed: 502 } as const;

/** A place's summary in SRP's export layout for its level: one row, our figures only (#6). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const { id } = await params;
  let summary;
  try {
    summary = await getReportSummary(id);
  } catch (error) {
    const problem = problemOf(error);
    if (problem === 'failed') console.error('summary.xlsx failed', error);
    return new Response(null, { status: STATUS[problem] });
  }
  if (!summary) return new Response(null, { status: 404 });
  const spec = specFor(summary.report.level);
  const body = await writeWorkbook([sheetOf(spec, [summary.report])]);
  const name = fileName(spec, summary.report);
  // An ASCII name for old clients, and the real one (RFC 6266/5987).
  const ascii = name.replace(/–/g, '-').normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '');
  return new Response(new Uint8Array(body), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      // Counts of real places: never kept by a shared cache.
      'Cache-Control': 'private, no-store',
    },
  });
}
