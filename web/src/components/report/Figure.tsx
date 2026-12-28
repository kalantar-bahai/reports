import { useFormatter, useTranslations } from 'next-intl';
import type { Shown, SummaryRow } from '@/lib/reports/summary';

/** A figure as shown: a number, Yes/No or text; not recorded as a dash, never 0. */
export function useShown() {
  const t = useTranslations('place');
  const format = useFormatter();
  return (v: Shown) => v === null ? t('notRecorded')
    : v.kind === 'number' ? format.number(v.value, { maximumFractionDigits: 1 })
    : v.kind === 'yes' ? t(v.value ? 'yes' : 'no') : v.value;
}

/** Highlights SRP's figure where it isn't ours. */
export const DIFFERS = 'bg-[#fefcbf] font-semibold text-[#975a16]';

/** One side's figure in a table cell; a dash, said to screen readers, where it isn't recorded. */
export function Value({ value }: { value: Shown }) {
  const t = useTranslations('place');
  const show = useShown();
  return <>{show(value)}{value === null && <span className="sr-only"> {t('notRecordedLabel')}</span>}</>;
}

/** Ours, and SRP's beside it where held; amber where they differ. For a list of figures. */
export function Figure({ row }: { row: SummaryRow }) {
  const t = useTranslations('place');
  const show = useShown();
  return (
    <span className={`inline-flex flex-col items-end rounded px-1 ${row.differs ? 'bg-[#fefcbf]' : ''}`}>
      <span className="text-[15px] font-semibold tabular-nums"><Value value={row.ours} /></span>
      {row.srp !== null && (
        <span className={`text-[12px] tabular-nums ${row.differs ? 'font-semibold text-[#975a16]' : 'text-[#718096]'}`}>
          {t(row.differs ? 'srpDiffers' : 'srp', { value: show(row.srp) })}
        </span>
      )}
    </span>
  );
}
