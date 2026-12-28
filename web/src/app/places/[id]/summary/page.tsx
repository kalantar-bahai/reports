import { connection } from 'next/server';
import ReportPlaceholder from '@/components/ReportPlaceholder';

/** A place's summary (SRP's Summary tables 1-5): a placeholder until the figures API exists (#2). */
export default async function SummaryPage() {
  await connection();
  return <ReportPlaceholder report="summary" />;
}
