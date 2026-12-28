'use client';

import { FindPicker, type FindGroup } from '@kalantar-bahai/activity-ui';
import { useRouter } from 'next/navigation';

/** Choose a place to open its summary: activity-ui's type-to-find picker, as nucleus-assistant and tutor-tracker. */
export default function PlacePicker({ label, groups }: { label: string; groups: FindGroup[] }) {
  const router = useRouter();
  return (
    <FindPicker id="place" label={label} groups={groups} value=""
      onChange={id => router.push(`/places/${encodeURIComponent(id)}/summary`)} />
  );
}
