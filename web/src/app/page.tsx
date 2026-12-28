import Link from 'next/link';
import { connection } from 'next/server';
import { getTranslations } from 'next-intl/server';
import AppHeader from '@/components/AppHeader';
import Card from '@/components/Card';
import Page, { Hint } from '@/components/Page';
import PlacePicker from '@/components/PlacePicker';
import ProblemCard from '@/components/ProblemCard';
import { displayName, getMe, getOpenablePlaces } from '@/lib/clusterNotebook';
import type { OpenablePlace } from '@/lib/clusterNotebook/types';
import { load } from '@/lib/problem';
import { requireSignedIn } from '@/lib/session';

const options = (places: OpenablePlace[], type: OpenablePlace['type']) =>
  places.filter(p => p.type === type).map(p => ({ value: p.id, label: p.name }));

/** Home: who you are, and a place to open, among the clusters and localities you may open. */
export default async function Home() {
  await connection();
  await requireSignedIn();
  const [t, app] = [await getTranslations('home'), await getTranslations('app')];
  const [me, places] = await Promise.all([load('getMe', getMe), load('getOpenablePlaces', getOpenablePlaces)]);
  return (
    <>
      <AppHeader title={app('name')}>
        <Link href="/signout" className="text-sm text-white">{t('signOut')}</Link>
      </AppHeader>
      <Page>
        {me.problem ? <ProblemCard problem={me.problem} /> : (
          <Hint>{me.data ? t('signedInAs', { name: displayName(me.data) }) : t('notLinked')}</Hint>
        )}
        {places.problem ? <ProblemCard problem={places.problem} /> : places.data.length === 0 ? (
          <Card><p className="p-4 text-[15px]">{t('noPlaces')}</p></Card>
        ) : (
          <Card>
            <div className="p-4">
              <PlacePicker label={t('choosePlace')} groups={[
                { label: t('clusters'), options: options(places.data, 'CLUSTER') },
                { label: t('localities'), options: options(places.data, 'LOCALITY') },
              ].filter(g => g.options.length > 0)} />
            </div>
          </Card>
        )}
      </Page>
    </>
  );
}
