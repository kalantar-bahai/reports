import { connection } from 'next/server';
import { getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page from '@/components/Page';
import ReportTabs from '@/components/ReportTabs';
import { requireSignedIn } from '@/lib/session';

/** A place's growth profile, one row per cycle: a placeholder until the cycles API exists (#2). */
export default async function GrowthPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireSignedIn();
  const { id } = await params;
  const t = await getTranslations('place');
  return (
    <>
      <AppHeader title={t('growth')} back="/" wide />
      <Page wide>
        <ReportTabs placeId={id} current="growth" />
        <Card><p className="p-4 text-[15px]">{t('comingSoon')}</p></Card>
      </Page>
    </>
  );
}
