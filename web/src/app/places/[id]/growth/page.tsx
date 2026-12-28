import { connection } from 'next/server';
import { getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page from '@/components/Page';
import ProblemCard from '@/components/ProblemCard';
import ReportFrame from '@/components/ReportFrame';
import { getReportSummary } from '@/lib/clusterNotebook';
import { load } from '@/lib/problem';
import { requireSignedIn } from '@/lib/session';

/** A place's growth profile, one row per cycle: a placeholder until the cycles API exists (#2), in the report frame (#13). */
export default async function GrowthPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireSignedIn();
  const { id } = await params;
  const [t, r, app] = [await getTranslations('place'), await getTranslations('reports'), await getTranslations('app')];
  // The place's name, where it is and which reports it has.
  const summary = await load('getReportSummary', () => getReportSummary(id));
  if (summary.problem || !summary.data) {
    return <><AppHeader title={app('name')} back="/" /><Page><ProblemCard problem={summary.problem ?? 'notFound'} /></Page></>;
  }
  return (
    <ReportFrame summary={summary.data} current="growth" hints={null} title={r('names.growth')}>
      <Card><p className="p-4 text-[15px]">{t('comingSoon')}</p></Card>
    </ReportFrame>
  );
}
