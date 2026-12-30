'use client';

import { useId, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import {
  commentAction, editDatesAction, finalizeAction, reopenAction, type CycleResult,
} from '@/app/places/[id]/growth/actions';

// The growth profile's buttons (#18). Each is shown only where cluster-notebook's flags allow it; cluster-notebook
// still decides, and its refusal is said in words.

/** What a cycle's controls act on; no cycleId: the begun cycle starting on `start`, not stored yet, which the first write stores. */
export interface CycleTarget { cycleId: string | null; start: string; placeId: string; clusterId: string }

const field = 'w-full rounded-[8px] border border-[#cbd5e0] px-3 py-2 text-[15px]';
const button = (primary: boolean) => `${primary ? 'btn-primary' : 'btn-secondary'} min-h-11 px-4 text-[15px]`;

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<CycleResult>, done?: () => void) => start(async () => {
    const result = await action();
    setError(result);
    if (result === null) done?.();
  });
  return { pending, error, run };
}

function ErrorLine({ error }: { error: string | null }) {
  const t = useTranslations('growth');
  if (!error) return null;
  return <p role="alert" className="text-[14px] font-semibold text-[#c53030]">{t.has(`error.${error}`) ? t(`error.${error}`) : t('error.failed')}</p>;
}

/** Refresh and finalize: one press, no form. The figures are worked out afresh on each read, so there's no Refresh. */
export function FinalizeButton({ target }: { target: CycleTarget }) {
  const t = useTranslations('growth.buttons');
  const { pending, error, run } = useRun();
  const { cycleId, start, placeId } = target;
  return (
    <div className="flex flex-col gap-1">
      <button type="button" className={button(true)} disabled={pending} onClick={() => run(() => finalizeAction(cycleId, placeId, start))}>
        {pending ? t('working') : t('finalize')}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}

/** A button that opens a small form in place; Cancel closes it. */
function Opens({ label, children }: { label: string; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className={button(false)} onClick={() => setOpen(true)}>{label}</button>;
  return <div className="flex w-full flex-col gap-2 rounded-[10px] border border-[#e2e8f0] bg-[#f7fafc] p-3">{children(() => setOpen(false))}</div>;
}

function FormButtons({ pending, close, submit }: { pending: boolean; close: () => void; submit: string }) {
  const t = useTranslations('growth.buttons');
  return (
    <div className="flex flex-wrap gap-2">
      <button type="submit" className={button(true)} disabled={pending}>{pending ? t('working') : submit}</button>
      <button type="button" className={button(false)} onClick={close}>{t('cancel')}</button>
    </div>
  );
}

/** The place's comment on a cycle; blank clears it. */
export function CommentForm({ target, comment }: { target: CycleTarget; comment: string | null }) {
  const t = useTranslations('growth');
  const { pending, error, run } = useRun();
  const id = useId();
  const { cycleId, start, placeId } = target;
  return (
    <Opens label={t(comment ? 'buttons.comment' : 'buttons.addComment')}>
      {close => (
        <form className="flex flex-col gap-2" onSubmit={e => {
          e.preventDefault();
          const text = String(new FormData(e.currentTarget).get('comment') ?? '');
          run(() => commentAction(cycleId, placeId, text, start), close);
        }}>
          <label htmlFor={id} className="text-[14px] font-semibold">{t('comment')}</label>
          <textarea id={id} name="comment" rows={3} maxLength={10_000} defaultValue={comment ?? ''} className={field} />
          <ErrorLine error={error} />
          <FormButtons pending={pending} close={close} submit={t('buttons.save')} />
        </form>
      )}
    </Opens>
  );
}

/** Reopens final figures (Administrators), with the reason, which is required. */
export function ReopenForm({ target }: { target: CycleTarget }) {
  const t = useTranslations('growth');
  const { pending, error, run } = useRun();
  const id = useId();
  const { cycleId, placeId } = target;
  if (!cycleId) return null;
  return (
    <Opens label={t('buttons.reopen')}>
      {close => (
        <form className="flex flex-col gap-2" onSubmit={e => {
          e.preventDefault();
          const reason = String(new FormData(e.currentTarget).get('reason') ?? '');
          run(() => reopenAction(cycleId, placeId, reason), close);
        }}>
          <label htmlFor={id} className="text-[14px] font-semibold">{t('reason')}</label>
          <textarea id={id} name="reason" rows={2} required maxLength={2000} className={field} />
          <ErrorLine error={error} />
          <FormButtons pending={pending} close={close} submit={t('reopenConfirm')} />
        </form>
      )}
    </Opens>
  );
}

/** A cycle's dates, or the next cycle's (stored once they are set); cluster-notebook proposes them. */
export function DatesForm({ target, start, end }: { target: CycleTarget; start: string; end: string }) {
  const t = useTranslations('growth');
  const { pending, error, run } = useRun();
  const id = useId();
  return (
    <Opens label={t('buttons.editDates')}>
      {close => (
        <form className="flex flex-col gap-2" onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          run(() => editDatesAction(target.clusterId, target.placeId, target.cycleId, target.start, String(data.get('start')),
            String(data.get('end'))), close);
        }}>
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-start`} className="text-[14px] font-semibold">{t('start')}</label>
              <input id={`${id}-start`} name="start" type="date" required defaultValue={start} className={field} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-end`} className="text-[14px] font-semibold">{t('end')}</label>
              <input id={`${id}-end`} name="end" type="date" required defaultValue={end} className={field} />
            </div>
          </div>
          <ErrorLine error={error} />
          <FormButtons pending={pending} close={close} submit={t('buttons.save')} />
        </form>
      )}
    </Opens>
  );
}
