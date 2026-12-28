import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReportPlace } from '@/lib/clusterNotebook/types';
import { reportHref, type ReportId } from '@/lib/reports/reports';

/** Cluster › locality › nucleus, each above the place a link to the same report there. */
export default function Breadcrumb({ places, report = 'summary' }: { places: ReportPlace[]; report?: ReportId | 'growth' }) {
  const t = useTranslations('place');
  if (places.length < 2) return null;
  return (
    <nav aria-label={t('breadcrumb')} className="text-[13px] text-[#4a5568]">
      <ol className="flex flex-wrap items-center gap-1">
        {places.map((p, i) => {
          const last = i === places.length - 1;
          return (
            <li key={p.id} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden="true">›</span>}
              {last ? <span aria-current="page" className="font-semibold text-[#2d3748]">{p.name}</span>
                : <Link href={reportHref(p.id, report)} className="inline-flex min-h-11 items-center font-semibold text-[#2c5282]">{p.name}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
