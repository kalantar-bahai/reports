import AppHeader from '@/components/AppHeader';
import Breadcrumb from '@/components/Breadcrumb';
import Page from '@/components/Page';
import PlaceSearch from '@/components/PlaceSearch';
import ReportList from '@/components/ReportList';
import { useTranslations } from 'next-intl';
import type { ReportPlace, ReportSummary } from '@/lib/clusterNotebook/types';
import { reportEntries, type ReportId } from '@/lib/reports/reports';

const options = (places: ReportPlace[], level: ReportPlace['level']) =>
  places.filter(p => p.level === level).map(p => ({ value: p.id, label: p.name }));

/**
 * A place's report page (#12, #13): the place, where it is and a search for the places below it, then the side list of
 * reports beside the report. Moving to another place keeps the report; another report keeps the place.
 */
export default function ReportFrame({ summary, current, hints, title, actions, children }: {
  summary: ReportSummary; current: ReportId | 'growth'; hints: React.ReactNode; title: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  const t = useTranslations('place');
  const { report } = summary;
  const below = [
    { label: t('localities'), options: options(report.children, 'LOCALITY') },
    { label: t('nuclei'), options: options(report.children, 'NUCLEUS') },
  ].filter(g => g.options.length > 0);
  return (
    <>
      <AppHeader title={report.name} subtitle={t(`level.${report.level}`)} back="/" wide />
      <Page wide>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <Breadcrumb places={report.places} report={current} />
            {hints}
          </div>
          {below.length > 0 && (
            <PlaceSearch label={t('goTo')} groups={below} report={current}
              here={{ label: t(`level.${report.level}`), options: [{ value: report.placeId, label: report.name }] }} />
          )}
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-7">
          <ReportList placeId={report.placeId} current={current} entries={reportEntries(summary.keys, report.level)} />
          <section aria-labelledby="report-title" className="flex min-w-0 flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="report-title" className="text-[22px] font-bold text-[#2d3748]">{title}</h2>
              {actions && <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">{actions}</div>}
            </div>
            {children}
          </section>
        </div>
      </Page>
    </>
  );
}
