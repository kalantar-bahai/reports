import { useTranslations } from 'next-intl';
import type { SummaryRow } from '@/lib/reports/summary';
import { DIFFERS, Value } from './Figure';

/** A row of ours and a row of SRP's, a column per item (Table 1's courses); SRP's cell highlighted where it differs. */
export default function CompareTable({ rows, caption }: { rows: SummaryRow[]; caption: string }) {
  const t = useTranslations('tables');
  const cell = 'px-3 py-2 text-right tabular-nums';
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-[14px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-[#2c5282] text-white">
            <td className="w-24 px-3 py-2" />
            {rows.map(r => <th key={r.key} scope="col" className="px-3 py-2 text-right font-semibold">{r.item}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf2f7]">
          <tr>
            <th scope="row" className="px-3 py-2 text-left font-semibold">{t('ours')}</th>
            {rows.map(r => <td key={r.key} className={`${cell} font-semibold`}><Value value={r.ours} /></td>)}
          </tr>
          <tr>
            <th scope="row" className="px-3 py-2 text-left font-normal text-[#4a5568]">{t('srp')}</th>
            {rows.map(r => <td key={r.key} className={`${cell} ${r.differs ? DIFFERS : 'text-[#4a5568]'}`}><Value value={r.srp} /></td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
