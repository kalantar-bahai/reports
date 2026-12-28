import { useTranslations } from 'next-intl';

/** Cluster › locality › nucleus. Names only for now: links follow once cluster-notebook gives the places' ids (reports#6). */
export default function Breadcrumb({ path }: { path: string[] }) {
  const t = useTranslations('place');
  if (path.length < 2) return null;
  return (
    <nav aria-label={t('breadcrumb')} className="text-[13px] text-[#4a5568]">
      <ol className="flex flex-wrap gap-1">
        {path.map((name, i) => (
          <li key={i} className="flex gap-1" aria-current={i === path.length - 1 ? 'page' : undefined}>
            {i > 0 && <span aria-hidden="true">›</span>}
            <span className={i === path.length - 1 ? 'font-semibold text-[#2d3748]' : undefined}>{name}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
