import ReportTable from '@/components/report/ReportTable';
import type { ReportSummary } from '@/lib/clusterNotebook/types';
import { summaryTables } from '@/lib/reports/summary';

/** The header facts and Tables 1-5 in SRP's order, with the rows SRP shows at the place's level. */
export default function SummaryTables({ summary }: { summary: ReportSummary }) {
  return summaryTables(summary).map(table => <ReportTable key={table.table} table={table} summary={summary} />);
}
