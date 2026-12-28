import Link from 'next/link';
import { connection } from 'next/server';
import { getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page from '@/components/Page';
import ProblemCard from '@/components/ProblemCard';
import { displayName, getMe } from '@/lib/clusterNotebook';
import { load } from '@/lib/problem';
import { requireSignedIn } from '@/lib/session';

/** Home: who cluster-notebook thinks the signed-in person is. The places and their reports come later (#2). */
export default async function Home() {
  await connection();
  await requireSignedIn();
  const [t, app] = [await getTranslations('home'), await getTranslations('app')];
  const me = await load('getMe', getMe);
  return (
    <>
      <AppHeader title={app('name')}>
        <Link href="/signout" className="text-sm text-white">{t('signOut')}</Link>
      </AppHeader>
      <Page>
        {me.problem ? <ProblemCard problem={me.problem} /> : (
          <Card>
            <p className="p-4 text-[15px]">{me.data ? t('signedInAs', { name: displayName(me.data) }) : t('notLinked')}</p>
          </Card>
        )}
      </Page>
    </>
  );
}
