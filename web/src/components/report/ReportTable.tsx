import { useTranslations } from 'next-intl';
import Card from '@/components/Card';
import type { ReportSummary } from '@/lib/clusterNotebook/types';
import type { SummaryTable } from '@/lib/reports/summary';
import CirclesTable from './CirclesTable';
import FigureList from './FigureList';
import Table1 from './Table1';
import Table2 from './Table2';

/**
 * One of SRP's summary tables, titled as SRP titles it, on its own: the Summary shows them all in order, and a page of
 * one table can show just one.
 */
export default function ReportTable({ table: { table, title, rows }, summary }: { table: SummaryTable; summary: ReportSummary }) {
  const t = useTranslations();
  const heading = title ?? t('tables.header');
  const { auxiliaryBoardMembers } = summary.report;
  return (
    <Card title={heading}>
      {table === 't1' ? <Table1 rows={rows} />
        : table === 't2' ? <Table2 rows={rows} caption={heading} />
        : table === 'cc' ? <CirclesTable rows={rows} caption={heading} />
        : <FigureList rows={rows} />}
      {table === 'header' && auxiliaryBoardMembers.length > 0 && (
        <div className="px-4 py-2">
          <p className="text-[12px] font-semibold text-[#4a5568]">{t('place.auxiliaryBoardMembers')}</p>
          <ul className="text-[14px]">{auxiliaryBoardMembers.map(name => <li key={name}>{name}</li>)}</ul>
        </div>
      )}
    </Card>
  );
}
