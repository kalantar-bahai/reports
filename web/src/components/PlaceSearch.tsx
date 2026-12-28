'use client';

import { FindPicker, type FindGroup } from '@kalantar-bahai/activity-ui';
import { useRouter } from 'next/navigation';
import { summaryHref } from '@/components/Breadcrumb';

/**
 * The places below this one, to open their summaries (#12): activity-ui's FindPicker, closed on this place until
 * tapped, and open over the page, not pushing it down. This place is the picker's choice, so it shows where you are.
 */
export default function PlaceSearch({ label, here, groups }: { label: string; here: FindGroup; groups: FindGroup[] }) {
  const router = useRouter();
  const current = here.options[0]?.value ?? '';
  return (
    <div className="relative h-[76px] w-full sm:w-[340px]">
      <div className="absolute inset-x-0 top-0 z-10 rounded-[10px] bg-[#f0f4f8]">
        <FindPicker id="place-below" label={label} groups={[here, ...groups]} value={current}
          onChange={id => { if (id !== current) router.push(summaryHref(id)); }} />
      </div>
    </div>
  );
}
