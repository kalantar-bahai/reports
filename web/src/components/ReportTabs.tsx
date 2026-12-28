import Link from 'next/link';
import { useTranslations } from 'next-intl';

/** Summary | Growth profile for a place. */
export default function ReportTabs({ placeId, current }: { placeId: string; current: 'summary' | 'growth' }) {
  const t = useTranslations('place');
  const tab = (which: 'summary' | 'growth') => (
    <Link href={`/places/${encodeURIComponent(placeId)}/${which}`} aria-current={current === which ? 'page' : undefined}
      className={`flex min-h-11 flex-1 items-center justify-center rounded-[8px] px-6 text-[14px] font-semibold sm:flex-none ${
        current === which ? 'bg-[#2c5282] text-white' : 'border border-[#e2e8f0] bg-white text-[#2c5282]'}`}>
      {t(which)}
    </Link>
  );
  return <nav aria-label={t('tabs')} className="flex w-full gap-2 sm:w-auto">{tab('summary')}{tab('growth')}</nav>;
}
