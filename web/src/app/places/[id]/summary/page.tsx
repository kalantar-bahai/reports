import { connection } from 'next/server';
import { getFormatter, getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Breadcrumb from '@/components/Breadcrumb';
import Page, { Hint } from '@/components/Page';
import PlaceSearch from '@/components/PlaceSearch';
import ProblemCard from '@/components/ProblemCard';
import ReportTabs from '@/components/ReportTabs';
import SummaryTables from '@/components/SummaryTables';
import { getReportSummary } from '@/lib/clusterNotebook';
import type { ReportPlace } from '@/lib/clusterNotebook/types';
import { load } from '@/lib/problem';
import { summaryTables } from '@/lib/reports/summary';
import { CLUSTER_TIME_ZONE } from '@/lib/reports/timeZone';
import { requireSignedIn } from '@/lib/session';

const options = (places: ReportPlace[], level: ReportPlace['level']) =>
  places.filter(p => p.level === level).map(p => ({ value: p.id, label: p.name }));

/** A place's summary: SRP's Summary tables 1-5 for a cluster, a locality or a nucleus, ours with SRP's beside (#6, #12). */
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
  const below = [
    { label: t('localities'), options: options(report.children, 'LOCALITY') },
    { label: t('nuclei'), options: options(report.children, 'NUCLEUS') },
  ].filter(g => g.options.length > 0);
  const base = `/places/${encodeURIComponent(id)}`;
  return (
    <>
      <AppHeader title={report.name} subtitle={t(`level.${report.level}`)} back="/" wide />
      <Page wide>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <Breadcrumb places={report.places} />
            <Hint>{t('dataAsOf', { time: format.dateTime(new Date(report.computedAt), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: CLUSTER_TIME_ZONE, timeZoneName: 'short' }) })}</Hint>
            {/* Only Table 3 counts over a period; it is shown for a cluster. */}
            {hasTable3 && <Hint>{t('period', { start: day(report.start), end: day(report.end) })}</Hint>}
            <Hint>{t('srpNote')}</Hint>
          </div>
          {below.length > 0 && (
            <PlaceSearch label={t('goTo')} groups={below}
              here={{ label: t(`level.${report.level}`), options: [{ value: report.placeId, label: report.name }] }} />
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ReportTabs placeId={id} current="summary" />
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <a href={`${base}/summary.xlsx`} download className="btn-primary flex h-11 items-center justify-center px-5">{t('download')}</a>
            {report.level === 'CLUSTER' && (
              <a href={`${base}/cluster.xlsx`} download className="btn-secondary flex h-11 items-center justify-center px-5">
                {t('downloadCluster')}
              </a>
            )}
          </div>
        </div>
        <SummaryTables summary={summary.data} />
      </Page>
    </>
  );
}
