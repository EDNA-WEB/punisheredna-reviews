import {latestEpisodes} from '@/lib/episodeFeed';
import {episodeLink,episodeCode} from '@/components/kf/SeriesHub';
import {streamAlerts} from '@/lib/streamAlerts';
import { headers } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import WatchlistButton from '@/components/WatchlistButton';
import EmptyState from '@/components/EmptyState';
import { IconBookmark } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function WatchlistPage() {
  const en = !!(await headers()).get('x-pathname')?.startsWith('/en/');
  const session = await getServerSession(authOptions);
  if (!session) redirect(en?'/en/login?callbackUrl=/en/watchlist':'/login');
  const viewerId = (session.user as any).id;

  const episodes=await latestEpisodes(viewerId).catch(()=>[]);
  const alerts=await streamAlerts(viewerId).catch(()=>[]);
  const items = await prisma.watchlistItem.findMany({
    where: { userId: viewerId },
    orderBy: { createdAt: 'desc' },
    include: { movie: { select: { id: true, originalTitle: true, title: true, slug: true, poster: true, year: true, genres: true } } }
  });

  return (
    <div className="pt-8">
      <h1 className="font-display font-extrabold text-3xl text-ink mb-2">{en?"Watchlist":"Chci vidět"}</h1>
      <p className="text-muted mb-8">{en?"Movies you saved for later.":"Filmy, které sis odložil na později."}</p>

      {!!episodes.length&&<section className="mb-8"><h2 className="font-bold text-lg">{en?'New episodes':'Nové epizody'}</h2>{episodes.map(m=><Link className="block border-b py-3" key={m.slug+episodeCode(m)} href={episodeLink(m,en)}>{en&&m.originalTitle||m.title} · {episodeCode(m)}</Link>)}</section>}
      {!!alerts.length&&<section className="mb-8">
       <h2 className="font-bold text-lg">{en?'Streaming alerts':'Hlídaná dostupnost'}</h2>
       {alerts.map(a=><Link className="flex flex-wrap gap-2 justify-between py-3 border-b" key={a.slug+a.region} href={(en?'/en':'')+'/movie/'+a.slug+'?watch='+a.region+'#stream'}>
         <strong>{en&&a.originalTitle||a.title} · {a.region}</strong>
         <span style={{color:'#653ac8'}}>{a.names.length?(en?'New on ':'Nově na ')+a.names.join(', '):en?'Watching for changes':'Hlídáme změny'}</span>
       </Link>)}
      </section>}
      {items.length === 0 ? (
        <EmptyState
          icon={<IconBookmark className="w-5 h-5" />}
          title={en?"Your watchlist is empty":"Zatím nic v seznamu"}
          description={en?"Use the Watchlist button on a movie page to save it here.":"Přidej si film tlačítkem „Chci vidět“ na jeho stránce."}
          actionLabel={en?"Browse movies":"Prohlédnout filmy"}
          actionHref={en?'/en/movies':'/filmy'}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-9">
          {items.map(({ movie }) => (
            <div key={movie.id}>
              <Link href={`${en?'/en':''}/movie/${movie.slug}`} className="block group">
                <div className="relative rounded overflow-hidden bg-surface aspect-[2/3] mb-2.5">
                  {movie.poster && <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url('${movie.poster}')` }} />}
                </div>
                <h4 className="font-display font-bold text-[15px] leading-snug text-ink group-hover:text-accent transition-colors">
                  {en&&movie.originalTitle||movie.title}
                </h4>
                {movie.year && <div className="text-xs text-muted mt-0.5">{movie.year}</div>}
              </Link>
              <div className="mt-2">
                <WatchlistButton en={en} movieId={movie.id} initialInWatchlist />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
