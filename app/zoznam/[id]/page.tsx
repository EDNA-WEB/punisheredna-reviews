import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { canSeeFavorites, FAVORITES_LIST_TITLE } from '@/lib/favoritesVisibility';
import { notFound } from 'next/navigation';
import { sharpImage } from '@/lib/imageQuality';
import DeleteMovieListButton from '@/components/DeleteMovieListButton';
import ListShelf from '@/components/kf/ListShelf';
import ShareLinkButton from '@/components/kf/ShareLinkButton';

export const dynamic = 'force-dynamic';

export default async function MovieListPage(props: { params: Promise<{ id: string }> }) {
  const { params } = { ...props, params: await props.params };
  const session = await getServerSession(authOptions);
  const viewerId = (session?.user as any)?.id as string | undefined;

  const list = await prisma.movieList.findUnique({
    where: { id: params.id },
    include: {
      author: { select: { id: true, name: true, avatar: true, favoritesVisibility: true } },
      items: {
        orderBy: { order: 'asc' },
        include: { movie: { select: { id: true, title: true, slug: true, poster: true, year: true, contentType: true } } }
      }
    }
  });
  if (!list) return notFound();
  if (list.title === FAVORITES_LIST_TITLE && !(await canSeeFavorites(list.author, viewerId, (session?.user as any)?.role === 'ADMIN'))) return notFound();

  const isOwn = list.authorId === viewerId;
  const seen = viewerId && list.items.length
    ? await prisma.seenMovie.findMany({ where: { userId: viewerId, movieId: { in: list.items.map((i) => i.movie.id) } }, select: { movieId: true } }).catch(() => [])
    : [];
  const films = list.items.filter((i) => i.movie.contentType !== 'Seriál').length;
  const series = list.items.length - films;
  const word = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;

  return (
    <div className="kf kf-dark kf-list">
      <div className="kf-w">
        <div className="kf-list-top">
          <div>
            <span className="kf-tag">Seznam</span>
            <h1>{list.title}</h1>
            <Link href={`/profile/${list.author.id}`} className="kf-list-by">
              {list.author.avatar ? <img src={sharpImage(list.author.avatar, 80) || list.author.avatar} alt="" /> : <span className="av">{list.author.name.slice(0, 1)}</span>}
              <b>{list.author.name}</b>
              <span>· {word(list.items.length, 'titul', 'tituly', 'titulů')} · {word(films, 'film', 'filmy', 'filmů')}, {word(series, 'seriál', 'seriály', 'seriálů')}</span>
            </Link>
          </div>
          <div className="kf-list-btns">
            <ShareLinkButton path={`/zoznam/${list.id}`} />
            {isOwn && <DeleteMovieListButton listId={list.id} />}
          </div>
        </div>
        <ListShelf
          listId={list.id}
          isOwn={isOwn}
          loggedIn={!!viewerId}
          initialSeen={seen.map((s) => s.movieId)}
          initialItems={list.items.map((i) => ({ id: i.id, movie: { ...i.movie, poster: i.movie.poster ? sharpImage(i.movie.poster, 342) || i.movie.poster : null } }))}
        />
      </div>
    </div>
  );
}
