import { useTranslations } from 'next-intl';
import { activityGrid, type SummaryRow } from '@/lib/reports/summary';
import { DIFFERS, Value } from './Figure';

const MEASURES = ['number', 'attendance', 'fof'] as const;

/** Table 2: a line per activity, our three measures and SRP's three beside them; SRP's highlighted where it differs. */
export default function Table2({ rows, caption }: { rows: SummaryRow[]; caption: string }) {
  const t = useTranslations('tables');
  const head = 'px-3 py-2 text-right font-semibold';
  const cell = 'px-3 py-2 text-right tabular-nums';
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-[14px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="bg-[#2c5282] text-white">
              <th scope="col" className="px-3 py-2 text-left font-semibold">{t('activity')}</th>
              {MEASURES.map(m => <th key={m} scope="col" className={head}>{t(`measure.${m}`)}</th>)}
              {MEASURES.map(m => <th key={`srp-${m}`} scope="col" className={`${head} border-l border-[#4a6fa5]`}>{t(`srpMeasure.${m}`)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf2f7]">
            {activityGrid(rows).map(line => {
              const total = line.item.startsWith('Total');
              return (
                <tr key={line.item}>
                  <th scope="row" className={`px-3 py-2 text-left ${total ? 'font-semibold' : 'font-normal'}`}>{line.item}</th>
                  {MEASURES.map(m => (
                    <td key={m} className={`${cell} font-semibold`}>{line.cells[m] && <Value value={line.cells[m].ours} />}</td>
                  ))}
                  {MEASURES.map(m => {
                    const r = line.cells[m];
                    return <td key={`srp-${m}`} className={`${cell} ${m === 'number' ? 'border-l border-[#edf2f7]' : ''} ${
                      r?.differs ? DIFFERS : 'text-[#4a5568]'}`}>{r && <Value value={r.srp} />}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="px-4 pb-3 pt-2 text-[13px] text-[#4a5568]">{t('fofNote')}</p>
    </>
  );
}
