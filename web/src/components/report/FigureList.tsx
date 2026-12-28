import type { SummaryRow } from '@/lib/reports/summary';
import { Figure } from './Figure';

/** A table of a few figures (the header facts, Tables 3-5): item and figure, in two columns on a wide screen. */
export default function FigureList({ rows }: { rows: SummaryRow[] }) {
  return (
    <ul className="grid lg:grid-cols-2 lg:gap-x-8 lg:px-4">
      {rows.map(r => (
        <li key={r.key} className="flex min-h-11 items-center justify-between gap-3 border-b border-[#edf2f7] px-4 py-2 lg:px-0">
          <span className="text-[14px]">{r.item}</span>
          <Figure row={r} />
        </li>
      ))}
    </ul>
  );
}
