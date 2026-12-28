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
import { hasSessionToken } from '@/lib/signIn';

const options = (places: OpenablePlace[], type: OpenablePlace['type']) =>
  places.filter(p => p.type === type).map(p => ({ value: p.id, label: p.name }));

/** Home: who you are, and a place to open, among the clusters and localities you may open. */
export default async function Home() {
  await connection();
  await requireSignedIn();
  const [t, app] = [await getTranslations('home'), await getTranslations('app')];
  const header = (
    <AppHeader title={app('name')}>
      <Link href="/signout" className="text-sm text-white">{t('signOut')}</Link>
    </AppHeader>
  );
  // Without a session token cluster-notebook would answer as for someone signed out: say so, don't ask it.
  if (!(await hasSessionToken())) {
    return <>{header}<Page><Card><div className="flex flex-col gap-3 p-4">
      <p role="alert" className="text-[15px]">{t('noToken')}</p>
      <Link href="/sign-in" className="btn-primary flex h-11 items-center justify-center">{t('signInAgain')}</Link>
    </div></Card></Page></>;
  }
  const [me, places] = await Promise.all([load('getMe', getMe), load('getOpenablePlaces', getOpenablePlaces)]);
  // Signed in with Clerk, sent a token, and cluster-notebook knows nobody: an unlinked sign-in, or a token it refused
  // (expired, another Clerk instance, or this app's origin not in its CLERK_AUTHORIZED_PARTIES). It answers both alike.
  if (!me.problem && !me.data) {
    console.warn('cluster-notebook answered me=null to a signed-in request: unlinked, or its token was refused');
    return <>{header}<Page><Card><p role="alert" className="p-4 text-[15px]">{t('notRecognised')}</p></Card></Page></>;
  }
  return (
    <>
      {header}
      <Page>
        {me.problem ? <ProblemCard problem={me.problem} /> : <Hint>{t('signedInAs', { name: displayName(me.data!) })}</Hint>}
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
