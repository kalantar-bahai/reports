import { useFormatter, useTranslations } from 'next-intl';
import Card from '@/components/Card';
import { activityGrid, summaryTables, type Shown, type SummaryRow } from '@/lib/reports/summary';
import type { ReportSummary } from '@/lib/clusterNotebook/types';

/** A figure as shown: a number, Yes/No or text; not recorded as a dash, never 0. */
function useShown() {
  const t = useTranslations('place');
  const format = useFormatter();
  return (v: Shown) => v === null ? t('notRecorded')
    : v.kind === 'number' ? format.number(v.value, { maximumFractionDigits: 1 })
    : v.kind === 'yes' ? t(v.value ? 'yes' : 'no') : v.value;
}

/** Ours, and SRP's beside it where held; amber where they differ. */
function Figure({ row }: { row: SummaryRow }) {
  const t = useTranslations('place');
  const show = useShown();
  return (
    <span className={`inline-flex flex-col items-end rounded px-1 ${row.differs ? 'bg-[#fefcbf]' : ''}`}>
      <span className="text-[15px] font-semibold tabular-nums">
        {show(row.ours)}{row.ours === null && <span className="sr-only"> {t('notRecordedLabel')}</span>}
      </span>
      {row.srp !== null && (
        <span className={`text-[12px] tabular-nums ${row.differs ? 'font-semibold text-[#975a16]' : 'text-[#718096]'}`}>
          {t(row.differs ? 'srpDiffers' : 'srp', { value: show(row.srp) })}
        </span>
      )}
    </span>
  );
}

function Rows({ rows }: { rows: SummaryRow[] }) {
  return (
    <ul className="divide-y divide-[#edf2f7]">
      {rows.map(r => (
        <li key={r.key} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2">
          <span className="text-[14px]">{r.item}</span>
          <Figure row={r} />
        </li>
      ))}
    </ul>
  );
}

function Activities({ rows }: { rows: SummaryRow[] }) {
  const t = useTranslations('tables');
  const measures = ['number', 'attendance', 'fof'] as const;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="text-left text-[12px] text-[#4a5568]">
              <th scope="col" className="px-4 py-2 font-semibold">{t('activity')}</th>
              {measures.map(m => <th key={m} scope="col" className="px-2 py-2 text-right font-semibold">{t(`measure.${m}`)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf2f7]">
            {activityGrid(rows).map(line => (
              <tr key={line.item}>
                <th scope="row" className="px-4 py-2 text-left font-normal">{line.item}</th>
                {measures.map(m => <td key={m} className="px-2 py-2 text-right">{line.cells[m] && <Figure row={line.cells[m]} />}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="px-4 pb-3 pt-1 text-[13px] text-[#4a5568]">{t('fofNote')}</p>
    </>
  );
}

/** The header facts and Tables 1-5, with the rows SRP shows at the place's level. */
export default function SummaryTables({ summary }: { summary: ReportSummary }) {
  const t = useTranslations();
  const { report } = summary;
  return (
    <>
      {summaryTables(summary).map(({ table, rows }) => (
        <Card key={table} title={t(`tables.${table}`)}>
          {table === 't2' ? <Activities rows={rows} /> : <Rows rows={rows} />}
          {table === 'header' && report.auxiliaryBoardMembers.length > 0 && (
            <div className="border-t border-[#edf2f7] px-4 py-2">
              <p className="text-[12px] font-semibold text-[#4a5568]">{t('place.auxiliaryBoardMembers')}</p>
              <ul className="text-[14px]">{report.auxiliaryBoardMembers.map(name => <li key={name}>{name}</li>)}</ul>
            </div>
          )}
        </Card>
      ))}
    </>
  );
}
