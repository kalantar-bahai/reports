import { getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page from '@/components/Page';
import { requireSignedIn } from '@/lib/session';

/** A place's report page before it has content: signed in only; the figures come from cluster-notebook later (#2). */
export default async function ReportPlaceholder({ report }: { report: 'summary' | 'growth' }) {
  await requireSignedIn();
  const t = await getTranslations('place');
  return (
    <>
      <AppHeader title={t(report)} back="/" />
      <Page>
        <Card><p className="p-4 text-[15px]">{t('comingSoon')}</p></Card>
      </Page>
    </>
  );
}
