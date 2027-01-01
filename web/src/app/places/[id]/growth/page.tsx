import Link from 'next/link';
import { connection } from 'next/server';
import { getFormatter, getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page, { Hint } from '@/components/Page';
import ProblemCard from '@/components/ProblemCard';
import ReportFrame from '@/components/ReportFrame';
import CyclePanel, { CycleComments } from '@/components/growth/CyclePanel';
import GrowthTable from '@/components/growth/GrowthTable';
import { getGrowthProfile } from '@/lib/clusterNotebook';
import { load } from '@/lib/problem';
import { growthSpecFor, growthTitles } from '@/lib/reports/exports';
import {
  commentCycles, currentCycle, CYCLE_RANGES, cycleRows, growthTables, panelCycles, rangeOf,
} from '@/lib/reports/growth';
import { requireSignedIn } from '@/lib/session';
import { cycleCounts, pageTimer } from '@/lib/timing';

/**
 * A place's growth profile (#18): the current cycle and what may be done with it, then each SRP table with a row per
 * cycle (the last 4 by default, as SRP), then the cycle comments. Ours only: figures are worked out afresh until final
 * (cluster-notebook #803), then a frozen record.
 */
export default async function GrowthPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ cycles?: string | string[] }>;
}) {
  await connection();
  const timer = pageTimer('growth');
  await requireSignedIn();
  timer.signedIn();
  const { id } = await params;
  const range = rangeOf((await searchParams).cycles);
  const [t, r, place, tableNames, app, format] = [await getTranslations('growth'), await getTranslations('reports'), await getTranslations('place'),
    await getTranslations('tables'), await getTranslations('app'), await getFormatter()];
  const profile = await load('getGrowthProfile', () => getGrowthProfile(id));
  timer.loaded();
  timer.logWhenSent(cycleCounts(profile.data?.cycles ?? [])); // where its time went (#30), in counts and ms only
  if (profile.problem || !profile.data) {
    return <><AppHeader title={app('name')} back="/" /><Page><ProblemCard problem={profile.problem ?? 'notFound'} /></Page></>;
  }
  const { summary, cycles } = profile.data;
  const { report } = summary;
  const all = cycleRows(cycles, 'all');
  const rows = cycleRows(cycles, range);
  const tables = growthTables(summary.keys, report.level, rows, growthTitles(growthSpecFor(report)));
  const base = `/places/${encodeURIComponent(id)}/growth`;
  const first = all[0] && format.dateTime(new Date(`${all[0].start}T00:00:00Z`), { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const ranges = (
    <nav aria-label={t('cycles')} className="flex flex-wrap items-center gap-2 text-[14px]">
      <span className="font-semibold text-[#4a5568]">{t('cycles')}</span>
      {CYCLE_RANGES.map(x => (
        <Link key={x} href={x === '4' ? base : `${base}?cycles=${x}`} aria-current={x === range ? 'page' : undefined} data-range={x}
          className={`flex min-h-11 items-center rounded-full border px-4 font-semibold ${
            x === range ? 'border-[#2c5282] bg-[#2c5282] text-white' : 'border-[#cbd5e0] bg-white text-[#4a5568]'}`}>
          {x === 'all' ? (first ? t('range.all', { first }) : t('range.allNone')) : t(`range.${x}`)}
        </Link>
      ))}
    </nav>
  );
  const download = (
    <a href={`${base}/download.xlsx`} download className="btn-primary flex h-11 items-center justify-center px-5">{place('download')}</a>
  );
  return (
    <ReportFrame summary={summary} current="growth" hints={<Hint>{t('subtitle')}</Hint>} title={r('names.growth')} actions={download}>
      {currentCycle(cycles) === null && <Card><p className="p-4 text-[15px]">{t('noCycles')}</p></Card>}
      {panelCycles(cycles).map((c, i) => <CyclePanel key={c.id ?? c.start} cycle={c} heading={i === 0 ? 'current' : 'cycle'} />)}
      {ranges}
      {rows.length === 0 ? <Card><p className="p-4 text-[15px]">{t('noRows')}</p></Card>
        : tables.map(x => <Card key={x.table} title={x.title ?? tableNames('header')}><GrowthTable table={x} /></Card>)}
      {rows.length > 0 && (
        <Card title={t('comments')}><CycleComments cycles={commentCycles(rows)} /></Card>
      )}
    </ReportFrame>
  );
}
