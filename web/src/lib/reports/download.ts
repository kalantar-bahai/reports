import { writeWorkbook, type SheetSpec } from '@/lib/excel';
import { problemOf } from '@/lib/problem';

const STATUS = { forbidden: 403, notFound: 404, noPage: 404, failed: 502 } as const;

/** cluster-notebook's refusal or failure as the download's status; a failure is logged. */
export function failedDownload(what: string, error: unknown): Response {
  const problem = problemOf(error);
  if (problem === 'failed') console.error(`${what} failed`, error);
  return new Response(null, { status: STATUS[problem] });
}

/** An .xlsx download named `name`. */
export async function xlsxResponse(sheets: SheetSpec[], name: string): Promise<Response> {
  const body = await writeWorkbook(sheets);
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
