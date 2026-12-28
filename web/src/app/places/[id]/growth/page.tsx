import { connection } from 'next/server';
import ReportPlaceholder from '@/components/ReportPlaceholder';

/** A place's growth profile, one row per cycle: a placeholder until the cycles API exists (#2). */
export default async function GrowthPage() {
  await connection();
  return <ReportPlaceholder report="growth" />;
}
