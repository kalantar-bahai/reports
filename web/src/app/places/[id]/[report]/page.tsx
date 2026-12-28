import { connection } from 'next/server';
import { getFormatter, getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page, { Hint } from '@/components/Page';
import ProblemCard from '@/components/ProblemCard';
import ReportFrame from '@/components/ReportFrame';
import SummaryTables from '@/components/SummaryTables';
import ReportTable from '@/components/report/ReportTable';
import { getReportSummary } from '@/lib/clusterNotebook';
import { load } from '@/lib/problem';
import { reportEntries, reportOf } from '@/lib/reports/reports';
import { summaryTables } from '@/lib/reports/summary';
import { CLUSTER_TIME_ZONE } from '@/lib/reports/timeZone';
import { requireSignedIn } from '@/lib/session';

/**
 * A place's report (#13): the Summary, SRP's tables 1-5 together for a cluster, a locality or a nucleus, or one of them
 * alone; ours with SRP's beside (#6, #12).
 */
export default async function ReportPage({ params }: { params: Promise<{ id: string; report: string }> }) {
  await connection();
  await requireSignedIn();
  const { id, report: reportId } = await params;
  const [t, r, app, format] = [await getTranslations('place'), await getTranslations('reports'), await getTranslations('app'), await getFormatter()];
  const which = reportOf(reportId);
  const summary = which ? await load('getReportSummary', () => getReportSummary(id)) : { problem: 'notFound' as const, data: null };
  const entry = which && summary.data && reportEntries(summary.data.keys, summary.data.report.level).find(e => e.id === which.id);
  if (summary.problem || !summary.data || !which || !entry) {
    return <><AppHeader title={app('name')} back="/" /><Page><ProblemCard problem={summary.problem ?? 'notFound'} /></Page></>;
  }
  const { report } = summary.data;
  const tables = summaryTables(summary.data);
  const shown = which.table === null ? tables : tables.filter(x => x.table === which.table);
  const day = (d: string) => format.dateTime(new Date(`${d}T00:00:00Z`), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const base = `/places/${encodeURIComponent(id)}`;
  const hints = (
    <>
      <Hint>{t('dataAsOf', { time: format.dateTime(new Date(report.computedAt), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: CLUSTER_TIME_ZONE, timeZoneName: 'short' }) })}</Hint>
      {/* Only Table 3 counts over a period; it is shown for a cluster. */}
      {shown.some(x => x.table === 't3') && <Hint>{t('period', { start: day(report.start), end: day(report.end) })}</Hint>}
      {which.table !== 'cc' && <Hint>{t('srpNote')}</Hint>}
    </>
  );
  const download = (href: string, label: string, primary = true) => (
    <a key={href} href={href} download className={`${primary ? 'btn-primary' : 'btn-secondary'} flex h-11 items-center justify-center px-5`}>{label}</a>
  );
  const actions = !entry.applies ? null : which.table === null ? [
    download(`${base}/summary.xlsx`, t('download')),
    report.level === 'CLUSTER' && download(`${base}/cluster.xlsx`, t('downloadCluster'), false),
  ] : download(`${base}/${which.id}/download.xlsx`, t('download'));
  return (
    <ReportFrame summary={summary.data} current={which.id} hints={hints} title={r(`names.${which.id}`)} actions={actions}>
      {!entry.applies ? (
        <Card><p className="p-4 text-[15px]">{r('notHere', { levels: format.list(entry.levels.map(l => r(`levels.${l}`)), { type: 'conjunction' }) })}</p></Card>
      ) : which.table === null ? <SummaryTables summary={summary.data} />
        : shown.map(x => <ReportTable key={x.table} table={x} summary={summary.data!} />)}
    </ReportFrame>
  );
}
