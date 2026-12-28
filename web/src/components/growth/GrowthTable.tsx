import { useFormatter, useTranslations } from 'next-intl';
import { Value } from '@/components/report/Figure';
import PartTabs from '@/components/report/PartTabs';
import { rowStatus, type GrowthTable as Table } from '@/lib/reports/growth';
import { table1Parts } from '@/lib/reports/summary';

const STATUS_STYLE = {
  fromSrp: 'bg-[#edf2f7] text-[#4a5568]', final: 'bg-[#c6f6d5] text-[#22543d]', finalByItself: 'bg-[#c6f6d5] text-[#22543d]',
  preliminary: 'bg-[#fefcbf] text-[#975a16]', none: 'bg-[#edf2f7] text-[#4a5568]',
} as const;

/** One SRP table over the cycles: a row per cycle, oldest at the top, with its status; a column per item. Ours only. */
function CycleTable({ columns, lines, caption }: { columns: { key: string; item: string }[]; lines: Table['lines']; caption: string }) {
  const t = useTranslations('growth');
  const tables = useTranslations('tables');
  const format = useFormatter();
  const day = (d: string) => format.dateTime(new Date(`${d}T00:00:00Z`), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  // Many columns (the circles, Books 11-14): closer together. The cycle stays in view when a phone scrolls sideways.
  const pad = columns.length > 8 ? 'px-2' : 'px-3';
  const head = `${pad} py-2 align-bottom font-semibold`;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[14px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-[#2c5282] text-white">
          <tr>
            <th scope="col" className={`${head} sticky left-0 whitespace-nowrap bg-[#2c5282] text-left`}>{t('cycleEnding')}</th>
            <th scope="col" className={`${head} text-left`}>{tables('status')}</th>
            {columns.map(c => <th key={c.key} scope="col" className={`${head} min-w-[4.5rem] text-right`}>{c.item}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf2f7]">
          {lines.map(({ cycle, values }) => {
            const status = rowStatus(cycle);
            return (
              <tr key={cycle.id ?? cycle.start} data-cycle={cycle.start}>
                <th scope="row" className="sticky left-0 whitespace-nowrap bg-white px-3 py-2 text-left font-semibold">{day(cycle.end)}</th>
                <td className="px-3 py-2">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold ${STATUS_STYLE[status]}`}>{t(`row.${status}`)}</span>
                </td>
                {columns.map(c => <td key={c.key} className={`${pad} py-2 text-right tabular-nums`}><Value value={values[c.key]} /></td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A table of the growth profile; Table 1 in its parts 1a-1d, a tab each, as on the summary. */
export default function GrowthTable({ table }: { table: Table }) {
  const t = useTranslations('tables');
  if (table.table === 't1') {
    const parts = table1Parts(table.columns).map(p => ({
      id: p.id, tab: t(`t1Part.${p.id}`), panel: <CycleTable columns={p.rows} lines={table.lines} caption={t(`t1Part.${p.id}`)} />,
    }));
    return <PartTabs label={t('t1Parts')} parts={parts} />;
  }
  // Table 2 and the circles: a tab per measure (No., Att., Friends of the Faith; Estimate, Named), a column per item,
  // so a laptop shows it without scrolling sideways.
  const measures = [...new Set(table.columns.flatMap(c => (c.measure ? [c.measure] : [])))];
  if (measures.length === 0) return <CycleTable columns={table.columns} lines={table.lines} caption={table.title ?? t('header')} />;
  const parts = measures.map(m => ({
    id: m, tab: t(`measure.${m}`),
    panel: <CycleTable columns={table.columns.filter(c => c.measure === m)} lines={table.lines} caption={`${table.title ?? t('header')} · ${t(`measure.${m}`)}`} />,
  }));
  return <PartTabs label={t('measures')} parts={parts} />;
}
