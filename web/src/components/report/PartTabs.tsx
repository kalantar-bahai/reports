'use client';

import { useId, useRef, useState } from 'react';

/** Tabs within one table (Table 1's 1a-1d). Every panel is drawn on the server; this only shows one at a time. */
export default function PartTabs({ label, parts }: { label: string; parts: { id: string; tab: string; panel: React.ReactNode }[] }) {
  const [current, setCurrent] = useState(parts[0]?.id);
  const base = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    const next = (i + parts.length) % parts.length;
    setCurrent(parts[next].id);
    buttons.current[next]?.focus();
  };
  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2 px-4 pt-3">
        {parts.map((p, i) => {
          const on = p.id === current;
          return (
            <button key={p.id} ref={el => { buttons.current[i] = el; }} type="button" role="tab" id={`${base}-${p.id}-tab`}
              aria-selected={on} aria-controls={`${base}-${p.id}`} tabIndex={on ? 0 : -1}
              onClick={() => setCurrent(p.id)}
              onKeyDown={e => { if (e.key === 'ArrowRight') move(i + 1); if (e.key === 'ArrowLeft') move(i - 1); }}
              className={`min-h-11 rounded-full border px-4 text-[13px] font-semibold ${
                on ? 'border-[#2c5282] bg-[#2c5282] text-white' : 'border-[#cbd5e0] bg-white text-[#4a5568]'}`}>
              {p.tab}
            </button>
          );
        })}
      </div>
      {parts.map(p => (
        <div key={p.id} role="tabpanel" id={`${base}-${p.id}`} aria-labelledby={`${base}-${p.id}-tab`} hidden={p.id !== current}>
          {p.panel}
        </div>
      ))}
    </div>
  );
}
