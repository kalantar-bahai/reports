import Link from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReportLevel } from '@/lib/clusterNotebook/types';
import { reportHref, type ReportEntry, type ReportId } from '@/lib/reports/reports';

const ALL = 3;

/**
 * The place's reports by name, grouped (#13): a link each, the place kept. One with no figures at this level is greyed,
 * not hidden, with the levels it is for. A side list on a wide screen; a menu above the report on a phone.
 */
export default function ReportList({ placeId, current, entries }: { placeId: string; current: ReportId | 'growth'; entries: ReportEntry[] }) {
  const t = useTranslations('reports');
  const format = useFormatter();
  const levels = (ls: ReportLevel[]) => format.list(ls.map(l => t(`levels.${l}`)), { type: 'conjunction' });
  const item = (id: ReportId | 'growth', applies: boolean, note: string | null) => {
    const name = t(`names.${id}`);
    const small = note && <small className={`ml-1 ${id === current ? 'text-[#e2e8f0]' : 'text-[#718096]'}`}>· {note}</small>;
    if (!applies) {
      const here = id === current;
      return (
        <li key={id}>
          <span aria-disabled="true" aria-current={here ? 'page' : undefined} data-report={id}
            className={`block rounded-[6px] px-3 py-2 text-[#a0aec0] ${here ? 'bg-[#e2e8f0]' : ''}`}>{name}<small className="ml-1">· {note}</small></span>
        </li>
      );
    }
    return (
      <li key={id}>
        <Link href={reportHref(placeId, id)} aria-current={id === current ? 'page' : undefined} data-report={id}
          className={`flex min-h-11 items-center rounded-[6px] px-3 py-2 ${id === current ? 'bg-[#2c5282] font-semibold text-white' : 'text-[#2d3748] hover:bg-[#e2e8f0]'}`}>
          <span>{name}{small}</span>
        </Link>
      </li>
    );
  };
  const heading = 'mb-1 px-3 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#718096]';
  const list = (
    <div className="flex flex-col gap-4 text-[14px]">
      <div>
        <h3 className={heading}>{t('groups.current')}</h3>
        <ul>{entries.map(e => item(e.id, e.applies, e.levels.length < ALL ? levels(e.levels) : null))}</ul>
      </div>
      <div>
        <h3 className={heading}>{t('groups.overTime')}</h3>
        <ul>{item('growth', true, null)}</ul>
      </div>
      <div>
        <h3 className={heading}>{t('groups.yours')}</h3>
        <p className="px-3 py-2 text-[#a0aec0]">{t('yoursLater')}</p>
      </div>
    </div>
  );
  return (
    <>
      <nav aria-label={t('list')} className="hidden w-[240px] flex-none lg:block">{list}</nav>
      <details className="rounded-[10px] border border-[#e2e8f0] bg-white lg:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-[14px] font-semibold text-[#2c5282]">
          {t('menu', { name: t(`names.${current}`) })}
        </summary>
        <nav aria-label={t('list')} className="border-t border-[#e2e8f0] p-2">{list}</nav>
      </details>
    </>
  );
}
