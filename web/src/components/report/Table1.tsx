import { useTranslations } from 'next-intl';
import { table1Parts, type SummaryRow } from '@/lib/reports/summary';
import CompareTable from './CompareTable';
import PartTabs from './PartTabs';

/** Table 1 in SRP's four parts, 1a-1d, a tab each. */
export default function Table1({ rows }: { rows: SummaryRow[] }) {
  const t = useTranslations('tables');
  const parts = table1Parts(rows).map(p => ({
    id: p.id, tab: t(`t1Part.${p.id}`), panel: <CompareTable rows={p.rows} caption={t(`t1Part.${p.id}`)} />,
  }));
  return <PartTabs label={t('t1Parts')} parts={parts} />;
}
