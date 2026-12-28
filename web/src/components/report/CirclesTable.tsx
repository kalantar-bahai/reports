import { useTranslations } from 'next-intl';
import { activityGrid, type SummaryRow } from '@/lib/reports/summary';
import { Value } from './Figure';

const MEASURES = ['estimate', 'named'] as const;

/** The concentric circles at a nucleus: a line per circle, its estimate and, where there is one, its named count. Ours alone. */
export default function CirclesTable({ rows, caption }: { rows: SummaryRow[]; caption: string }) {
  const t = useTranslations('tables');
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-[14px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-[#2c5282] text-white">
            <th scope="col" className="px-3 py-2 text-left font-semibold">{t('circle')}</th>
            {MEASURES.map(m => <th key={m} scope="col" className="px-3 py-2 text-right font-semibold">{t(`measure.${m}`)}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf2f7]">
          {activityGrid(rows).map(line => (
            <tr key={line.item}>
              <th scope="row" className="px-3 py-2 text-left font-normal">{line.item}</th>
              {MEASURES.map(m => (
                <td key={m} className="px-3 py-2 text-right font-semibold tabular-nums">{line.cells[m] && <Value value={line.cells[m].ours} />}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
