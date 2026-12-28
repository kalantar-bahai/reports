import Link from 'next/link';
import { useTranslations } from 'next-intl';
import Card from '@/components/Card';
import { summaryHref } from '@/components/Breadcrumb';
import type { ReportPlace } from '@/lib/clusterNotebook/types';

/** The places below this one (a cluster's localities and nuclei, a locality's nuclei), to open their summaries. */
export default function PlacesBelow({ places }: { places: ReportPlace[] }) {
  const t = useTranslations('place');
  const groups = [
    { title: t('localities'), places: places.filter(p => p.level === 'LOCALITY') },
    { title: t('nuclei'), places: places.filter(p => p.level === 'NUCLEUS') },
  ].filter(g => g.places.length > 0);
  return groups.map(g => (
    <Card key={g.title} title={g.title}>
      <ul className="divide-y divide-[#edf2f7]">
        {g.places.map(p => (
          <li key={p.id}>
            <Link href={summaryHref(p.id)} className="flex min-h-11 items-center justify-between px-4 py-2 text-[15px] text-[#2c5282]">
              <span>{p.name}</span><span aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  ));
}
