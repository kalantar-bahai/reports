import { connection } from 'next/server';
import { getFormatter, getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Breadcrumb from '@/components/Breadcrumb';
import Page, { Hint } from '@/components/Page';
import ProblemCard from '@/components/ProblemCard';
import ReportTabs from '@/components/ReportTabs';
import SummaryTables from '@/components/SummaryTables';
import { getReportSummary } from '@/lib/clusterNotebook';
import { load } from '@/lib/problem';
import { summaryTables } from '@/lib/reports/summary';
import { CLUSTER_TIME_ZONE } from '@/lib/reports/timeZone';
import PlacesBelow from '@/components/PlacesBelow';
import { requireSignedIn } from '@/lib/session';

/** A place's summary: SRP's Summary tables 1-5 for a cluster, a locality or a nucleus, ours with SRP's beside (#6). */
export default async function SummaryPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireSignedIn();
  const { id } = await params;
  const [t, app, format] = [await getTranslations('place'), await getTranslations('app'), await getFormatter()];
  const summary = await load('getReportSummary', () => getReportSummary(id));
  if (summary.problem || !summary.data) {
    return <><AppHeader title={app('name')} back="/" /><Page><ProblemCard problem={summary.problem ?? 'notFound'} /></Page></>;
  }
  const { report } = summary.data;
  const day = (d: string) => format.dateTime(new Date(`${d}T00:00:00Z`), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const hasTable3 = summaryTables(summary.data).some(t3 => t3.table === 't3');
  const href = `/places/${encodeURIComponent(id)}/summary.xlsx`;
  return (
    <>
      <AppHeader title={report.name} subtitle={t(`level.${report.level}`)} back="/" />
      <Page>
        <Breadcrumb places={report.places} />
        <ReportTabs placeId={id} current="summary" />
        <div className="flex flex-col gap-1">
          <Hint>{t('dataAsOf', { time: format.dateTime(new Date(report.computedAt), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: CLUSTER_TIME_ZONE, timeZoneName: 'short' }) })}</Hint>
          {/* Only Table 3 counts over a period; it is shown for a cluster. */}
          {hasTable3 && <Hint>{t('period', { start: day(report.start), end: day(report.end) })}</Hint>}
          <Hint>{t('srpNote')}</Hint>
        </div>
        <a href={href} download className="btn-primary flex h-11 items-center justify-center">{t('download')}</a>
        {report.level === 'CLUSTER' && (
          <a href={`/places/${encodeURIComponent(id)}/cluster.xlsx`} download className="btn-secondary flex h-11 items-center justify-center">
            {t('downloadCluster')}
          </a>
        )}
        <SummaryTables summary={summary.data} />
        <PlacesBelow places={report.children} />
      </Page>
    </>
  );
}
