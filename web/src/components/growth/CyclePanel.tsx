import { useFormatter, useTranslations } from 'next-intl';
import type { ReportCycle } from '@/lib/clusterNotebook/types';
import { CLUSTER_TIME_ZONE } from '@/lib/reports/timeZone';
import { CommentForm, DatesForm, FiguresButton, ReopenForm } from './CycleControls';

/** A date and a time, in the cluster's time zone; a day alone, as SRP writes it. */
export function useCycleFormat() {
  const format = useFormatter();
  return {
    day: (d: string) => format.dateTime(new Date(`${d}T00:00:00Z`), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
    time: (t: string) => format.dateTime(new Date(t), {
      day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: CLUSTER_TIME_ZONE, timeZoneName: 'short',
    }),
  };
}

/** Where a cycle's figures stand: preliminary since its last refresh, final (by hand, by itself or SRP's), or none yet. */
export function StatusLine({ cycle }: { cycle: ReportCycle }) {
  const t = useTranslations('growth');
  const { day, time } = useCycleFormat();
  const parts: string[] = [];
  if (cycle.status === 'NONE') parts.push(t('status.none'));
  if (cycle.status === 'PRELIMINARY') {
    parts.push(cycle.computedAt ? t('status.preliminary', { time: time(cycle.computedAt) }) : t('row.preliminary'));
    // A reopened cycle isn't made final by itself again.
    if (cycle.finalByItselfOn && !cycle.reopenedAt) parts.push(t('status.finalBy', { date: day(cycle.finalByItselfOn) }));
  }
  if (cycle.status === 'FINAL') {
    if (cycle.figuresSource === 'SRP_IMPORT') parts.push(t('status.fromSrp'));
    else if (cycle.finalizedAutomatically && cycle.finalizedAt) parts.push(t('status.finalByItself', { date: time(cycle.finalizedAt) }));
    else if (cycle.finalizedAt) parts.push(t('status.final', { time: time(cycle.finalizedAt) }));
  }
  if (cycle.figuresSource) parts.push(t(`source.${cycle.figuresSource}`));
  return (
    <div className="flex flex-col gap-1 text-[14px] text-[#4a5568]">
      <p data-status={cycle.status}>{parts.join(' · ')}</p>
      {cycle.reopenedAt && cycle.status !== 'FINAL' && (
        <p className="text-[#975a16]">{t('status.reopened', { time: time(cycle.reopenedAt), reason: cycle.reopenReason ?? '' })}</p>
      )}
    </div>
  );
}

/**
 * A cycle that can still change, or the current one: its dates and status, and the buttons cluster-notebook allows the
 * caller (Refresh figures, Edit comment, Refresh and finalize; Reopen for an Administrator; Edit dates).
 */
export default function CyclePanel({ cycle, heading }: { cycle: ReportCycle; heading: 'current' | 'cycle' }) {
  const t = useTranslations('growth');
  const { day } = useCycleFormat();
  const target = { cycleId: cycle.id, placeId: cycle.placeId, clusterId: cycle.clusterId };
  const any = cycle.canRefresh || cycle.canComment || cycle.canFinalize || cycle.canReopen || cycle.canEditDates;
  return (
    <section aria-label={t(heading, { start: day(cycle.start), end: day(cycle.end) })} data-panel={cycle.start}
      className="flex flex-col gap-3 rounded-[10px] border border-[#bee3f8] bg-[#ebf4ff] p-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-[17px] font-bold text-[#2d3748]">{t(heading, { start: day(cycle.start), end: day(cycle.end) })}</h3>
        <StatusLine cycle={cycle} />
      </div>
      {any && (
        <>
          <div className="flex flex-wrap items-start gap-2">
            {cycle.canRefresh && <FiguresButton target={target} kind="refresh" />}
            {cycle.canComment && <CommentForm target={target} comment={cycle.comment} />}
            {cycle.canFinalize && <FiguresButton target={target} kind="finalize" primary />}
            {cycle.canReopen && <ReopenForm target={target} />}
            {cycle.canEditDates && <DatesForm target={target} start={cycle.start} end={cycle.end} />}
          </div>
          <p className="text-[13px] text-[#4a5568]">{t('buttonsNote')}</p>
        </>
      )}
    </section>
  );
}

/** The next cycle, as cluster-notebook proposes it, with Edit dates where allowed (which stores it). */
export function NextCycle({ cycle }: { cycle: ReportCycle }) {
  const t = useTranslations('growth');
  const { day } = useCycleFormat();
  return (
    <div className="flex flex-wrap items-center gap-3 text-[14px] text-[#4a5568]" data-panel="next">
      <span>{t('next', { start: day(cycle.start), end: day(cycle.end) })}</span>
      {cycle.canEditDates && <DatesForm target={{ cycleId: null, placeId: cycle.placeId, clusterId: cycle.clusterId }} start={cycle.start} end={cycle.end} />}
    </div>
  );
}

/** Each cycle's comment, newest first; draft while preliminary. A final cycle's Reopen is here too, for an Administrator. */
export function CycleComments({ cycles }: { cycles: ReportCycle[] }) {
  const t = useTranslations('growth');
  const { day } = useCycleFormat();
  return (
    <ul className="divide-y divide-[#edf2f7]">
      {cycles.map(c => {
        const target = { cycleId: c.id, placeId: c.placeId, clusterId: c.clusterId };
        return (
          <li key={c.id ?? c.start} data-comment={c.start} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-[#2d3748]">
                {day(c.end)}{c.status !== 'FINAL' && <span className="font-normal text-[#975a16]"> · {t('draft')}</span>}
              </p>
              {(c.canComment || c.canReopen) && (
                <div className="flex flex-wrap gap-2">
                  {c.canComment && <CommentForm target={target} comment={c.comment} />}
                  {c.canReopen && <ReopenForm target={target} />}
                </div>
              )}
            </div>
            <p className={`whitespace-pre-line text-[15px] ${c.comment ? '' : 'text-[#718096]'}`}>{c.comment ?? t('noComment')}</p>
          </li>
        );
      })}
    </ul>
  );
}
