import { prisma } from '@/lib/prisma';
import { detectTvMode } from '@/lib/tvMode';
import {
  getCachedMovieBySlug,
  getCachedMovieTrivia,
  getCachedMovieSeasons,
  getCachedMovieVideos,
  getCachedRelatedNews,
  getCachedRatersAndWatchlist
} from '@/lib/cachedMovieData';
import { computeBoxOffice } from '@/lib/boxOffice';
import { movieJsonLd } from '@/lib/jsonLd';
import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { mdToHtml, youtubeVideoId } from '@/lib/markdown';
import { displayUserName } from '@/lib/deletedUser';
import { logActivity } from '@/lib/logActivity';
import { recordRecentView } from '@/lib/recentlyViewed';
import { after } from 'next/server';
import MovieNoteBox from '@/components/MovieNoteBox';
import SimilarMoviesBox from '@/components/SimilarMoviesBox';
import AdminQuickEditButton from '@/components/AdminQuickEditButton';
import AdminQuickDeleteButton from '@/components/AdminQuickDeleteButton';
import WatchlistButton from '@/components/WatchlistButton';
import BoxOfficeStatus from '@/components/BoxOfficeStatus';
import { tmdbGetLiveBoxOffice } from '@/lib/tmdb';
import MovieGallery from '@/components/MovieGallery';
import MovieTabsSection from '@/components/MovieTabsSection';
import MovieGoToTabButton from '@/components/MovieGoToTabButton';
import ReviewSortSelect from '@/components/ReviewSortSelect';
import MovieVideoTabs from '@/components/MovieVideoTabs';
import OnlineEpisodeBrowser from '@/components/OnlineEpisodeBrowser';
import ReportOnlineButton from '@/components/ReportOnlineButton';
import YouTubeSubtitlePlayer from '@/components/YouTubeSubtitlePlayer';
import FlagCZ from '@/components/FlagCZ';
import WhereToWatchBox from '@/components/WhereToWatchBox';
import OnlinePlayButton from '@/components/OnlinePlayButton';
import { ONLINE_WATCHING_ENABLED } from '@/lib/onlineFeature';
import RelatedNewsBox from '@/components/RelatedNewsBox';
import FilmProfile, { SectionHead, type FilmProfileData } from '@/components/film/FilmProfile';
import TagsBox from '@/components/TagsBox';
import MovieLinksBox from '@/components/MovieLinksBox';
import MoviePremieresBox from '@/components/MoviePremieresBox';
import MovieQuickActionsBar from '@/components/MovieQuickActionsBar';
import MovieDiscussionSection from '@/components/MovieDiscussionSection';
import ExpandableSynopsis from '@/components/ExpandableSynopsis';
import ExpandableReviewBody from '@/components/ExpandableReviewBody';
import MovieRatersLists from '@/components/MovieRatersLists';
import RatingDistributionChart from '@/components/RatingDistributionChart';
import { getDictionary, getUserLanguage } from '@/lib/i18n';
import { computePercent, computeBlendedPercent, scoreColorStyle } from '@/lib/rating';
import { isActiveMember } from '@/lib/membership';
import { getCastDetails } from '@/lib/castDetails';
import PersonNameList from '@/components/PersonNameList';
import StarRating from '@/components/StarRating';
import MovieRatingWidget from '@/components/MovieRatingWidget';
import CriticBadge from '@/components/CriticBadge';
import CollapsibleReviewComments from '@/components/CollapsibleReviewComments';
import ReviewActions from '@/components/ReviewActions';
import ReactionButtons from '@/components/ReactionButtons';
import { IconUser, IconClock, IconPlay } from '@/components/Icons';

import { valueLabel, valueListLabel } from '@/lib/valueLabels';
import { headers } from 'next/headers';
export const dynamic = 'force-dynamic';

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { params } = { ...props, params: await props.params };
  const movie = await prisma.movie.findUnique({
    where: { slug: params.slug },
    select: { title: true, synopsis: true, poster: true, year: true, genres: true, contentType: true }
  });
  if (!movie) return {};

  const description = movie.synopsis
    ? movie.synopsis.slice(0, 160)
    : `${movie.contentType === 'Seriál' ? 'Seriál' : 'Film'}${movie.year ? ` z roku ${movie.year}` : ''}${movie.genres ? ` — ${valueListLabel(movie.genres)}` : ''}. Recenze, hodnocení a diskuze na KrálFilmu.cz.`;

  return {
    title: movie.title,
    description,
    openGraph: {
      title: movie.title,
      description,
      images: movie.poster ? [{ url: movie.poster }] : undefined,
      type: 'video.movie'
    },
    twitter: {
      card: 'summary_large_image',
      title: movie.title,
      description,
      images: movie.poster ? [movie.poster] : undefined
    }
  };
}

export default async function MoviePage(props: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { params, searchParams } = { ...props, params: await props.params, searchParams: await props.searchParams };
  const session = await getServerSession(authOptions);
  const viewerId = (session?.user as any)?.id;
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const isTv = await detectTvMode();
  const sortMode = ['likes', 'newest', 'oldest', 'rating', 'karma'].includes(searchParams?.sort || '') ? searchParams!.sort! : 'rating';

  // Tieto štyri dopyty na sebe navzájom nezávisia (ani jeden nepotrebuje
  // výsledok iného) — spustíme ich preto SÚBEŽNE namiesto postupne za sebou.
  // Táto stránka je najnavštevovanejšia a výpočtovo najnáročnejšia na webe
  // (20 dopytov do databázy pri jednom zobrazení), takže aj takéto zrýchlenie
  // sa tu prejaví citeľne — a nič sa pritom nemení na tom, ČO sa reálne deje.
  const [viewer, settings, dict, movie] = await Promise.all([
    viewerId ? prisma.user.findUnique({ where: { id: viewerId }, select: { membershipUntil: true } }) : Promise.resolve(null),
    prisma.settings.findUnique({ where: { id: 'singleton' }, select: { onlineFreeForAll: true, boxOfficeRankedTotal: true } }),
    getUserLanguage().then((lang) => getDictionary(lang)),
    getCachedMovieBySlug(params.slug)
  ]);
  const isMember = settings?.onlineFreeForAll || !!(viewer?.membershipUntil && viewer.membershipUntil > new Date());
  const t = (key: string) => dict[key] || key;

  if (!movie) return notFound();
  if (!movie.approved && movie.submittedById !== viewerId && !isAdmin) return notFound();

  // Golden Ticket členovia vidia novo pridaný film hneď, ostatní registrovaní
  // až o 2 hodiny neskôr — samostatná kontrola od "isMember" vyššie (tá je
  // špecificky pre online sledovanie, nie pre celkovú viditeľnosť filmu).
  if (!isAdmin) {
    const isVisibilityMember = await isActiveMember(viewerId);
    if (!isVisibilityMember) {
      const visibleAt = new Date(new Date(movie.createdAt).getTime() + 2 * 60 * 60 * 1000);
      if (visibleAt > new Date()) {
        const minutesLeft = Math.max(1, Math.ceil((visibleAt.getTime() - Date.now()) / (60 * 1000)));
        return (
          <div className="pt-10 max-w-lg mx-auto text-center">
            <img src="/golden-ticket-badge.svg" alt="" width={48} height={48} className="mx-auto mb-4" />
            <h1 className="font-display font-bold text-xl text-ink mb-2">Tento titul bude dostupný brzy</h1>
            <p className="text-sm text-muted mb-1">
              Golden Ticket členové ho už mohou vidět — ostatním bude dostupný přibližně za {minutesLeft}{' '}
              {minutesLeft === 1 ? 'minútu' : minutesLeft < 5 ? 'minúty' : 'minut'}.
            </p>
            <Link href="/nastavenia/clenstvo" className="inline-block mt-4 text-accent text-sm font-semibold hover:underline">
              Zjistit více o členství →
            </Link>
          </div>
        );
      }
    }
  }

  // Dáta z cache prešli cez JSON serializáciu, takže "releaseDate" je tu
  // REŤAZEC, nie skutočný Date objekt — priame porovnávanie (">"/">=") aj
  // volanie dátumových metód na reťazci by tichou chybou dávalo nesprávny
  // výsledok (nie pád, čo je zákernejšie). Táto jedna normalizovaná premenná
  // sa preto používa VŠADE nižšie namiesto priameho "movie.releaseDate".
  const movieReleaseDate = movie.releaseDate ? new Date(movie.releaseDate) : null;

  if (viewerId) {
    logActivity(viewerId, `Profil filmu ${movie.title}`, `/movie/${movie.slug}`);
    // Nedávno prohlížené — zapíše sa až po odoslaní stránky, nespomalí ju.
    if (movie.approved) {
      const movieId = movie.id;
      after(() => recordRecentView(viewerId, movieId).catch((e) => console.error('[recentlyViewed]', e)));
    }
  }

  const percent = computeBlendedPercent(movie.ratings, movie.tmdbVoteAverage, movie.tmdbVoteCount);
  const isUpcoming = !!(movieReleaseDate && movieReleaseDate > new Date());
  const oneMonthAgoForCinemas = new Date();
  oneMonthAgoForCinemas.setMonth(oneMonthAgoForCinemas.getMonth() - 1);
  const isInCinemas = !!(movie.nowShowing && (!movieReleaseDate || movieReleaseDate >= oneMonthAgoForCinemas));
  // Ak je film prepojený s TMDb, rozpočet a tržby naťahujeme VŽDY naživo — sú to
  // hodnoty, čo sa v čase menia (film ešte v kinách zarába), takže sa nikdy neukladajú
  // do našej databázy, len sa zobrazí aktuálny stav priamo z TMDb.
  const liveBoxOffice = movie.tmdbId ? await tmdbGetLiveBoxOffice(movie.tmdbId) : null;
  const effectiveBudget = liveBoxOffice?.budget ?? movie.budget;
  // Filmy, čo vyšli LEN na VOD, box office nemajú (žiadne tržby z kín) — box
  // office sekcia sa im na profile vôbec nezobrazí.
  const isVodOnly = movie.premiereDates.length > 0 && movie.premiereDates.every((p) => p.type === 'VOD');
  const effectiveBoxOffice = liveBoxOffice?.boxOffice ?? movie.boxOffice;

  // Poradie v Box Office rebríčku sa NEPOČÍTA tu (to by pri každom zobrazení
  // stránky prehľadávalo celú filmotéku) — číta sa hotové z databázy,
  // prepočítava sa hromadne cez tlačidlo v administrácii.
  const boxOfficeRank = movie.boxOfficeRank ?? null;
  const boxOfficeRankType = movie.boxOfficeRankType as 'profit' | 'flop' | null;
  const boxOfficeTotalRanked = settings?.boxOfficeRankedTotal ?? 0;
  const myRating = viewerId ? movie.ratings.find((r) => r.userId === viewerId) : null;
  const myReview = viewerId ? movie.reviews.find((r) => r.authorId === viewerId) : null;
  const movieTags = movie.tags
    ? movie.tags.split(',').map((tg) => tg.trim()).filter(Boolean)
    : [];
  const searchTerms = Array.from(
    new Set(
      [movie.title, movie.originalTitle, ...(movie.tags ? movie.tags.split(',') : [])]
        .map((t) => (t || '').trim())
        .filter((t) => t.length > 1)
    )
  );

  // Týchto desať dopytov závisí už len na "movie.id" (a prípadne viewerId),
  // nie navzájom na sebe — spustíme ich preto naraz jedným Promise.all
  // namiesto desiatich samostatných "await" za sebou. Toto je presne ten
  // typ zrýchlenia, čo sa oplatí na najťažšej stránke webu.
  const [
    myNote,
    isInWatchlistRaw,
    isInFavoritesRaw,
    relatedNews,
    trivia,
    seasons,
    watchedEpisodeRows,
    movieVideos,
    ratersAndWatchlist
  ] = await Promise.all([
    viewerId ? prisma.movieNote.findUnique({ where: { movieId_userId: { movieId: movie.id, userId: viewerId } } }) : Promise.resolve(null),
    viewerId ? prisma.watchlistItem.findUnique({ where: { userId_movieId: { userId: viewerId, movieId: movie.id } } }) : Promise.resolve(null),
    viewerId
      ? prisma.movieListItem.findFirst({ where: { movieId: movie.id, list: { authorId: viewerId, title: 'Obľúbené' } } })
      : Promise.resolve(null),
    getCachedRelatedNews(searchTerms, isMember),
    getCachedMovieTrivia(movie.id),
    movie.contentType === 'Seriál' ? getCachedMovieSeasons(movie.id) : Promise.resolve([]),
    viewerId
      ? prisma.watchedEpisode.findMany({
          where: { userId: viewerId, episode: { season: { movieId: movie.id } } },
          select: { episodeId: true }
        })
      : Promise.resolve([]),
    getCachedMovieVideos(movie.id),
    getCachedRatersAndWatchlist(movie.id)
  ]);
  const { ratersUsers, wantToWatchUsers } = ratersAndWatchlist;

  const isInWatchlist = !!isInWatchlistRaw;
  const isInFavorites = !!isInFavoritesRaw;
  const watchedEpisodeIds = new Set(watchedEpisodeRows.map((w) => w.episodeId));
  const raters = ratersUsers.filter((r) => !r.user.banned).map((r) => ({ id: r.user.id, name: r.user.name, value: r.value }));
  const wantToWatch = wantToWatchUsers.filter((w) => !w.user.banned).map((w) => ({ id: w.user.id, name: w.user.name }));

  // Pri seriáli môžu jednotlivé série vychádzať naprieč viacerými rokmi — namiesto
  // jedného čísla (rok premiéry) preto v hlavičke zobrazíme celý rozsah, napr.
  // "2022–2026", ak seriál stále beží alebo mal série v rôznych rokoch.
  const seasonYears = seasons.map((s) => (s.releaseDate ? new Date(s.releaseDate).getFullYear() : null)).filter((y): y is number => !!y);
  const displayYear =
    seasonYears.length > 1
      ? Math.min(...seasonYears) === Math.max(...seasonYears)
        ? String(Math.min(...seasonYears))
        : `${Math.min(...seasonYears)}–${Math.max(...seasonYears)}`
      : movie.year;
  const videoGroups = [
    { key: 'trailer', label: t('movie.trailery') },
    { key: 'tv_spot', label: t('movie.tv_spoty') },
    { key: 'ukazka', label: t('movie.ukazky_z_filmu') }
  ].map((g) => ({
    ...g,
    videos: movieVideos
      .filter((v) => v.category === g.key)
      .map((v) => ({ id: v.id, title: v.title, youtubeId: youtubeVideoId(v.url), subtitles: v.subtitles }))
      .filter((v) => v.youtubeId) as { id: string; title: string | null; youtubeId: string; subtitles: { startTime: number; endTime: number; text: string }[] }[]
  }));
  const totalVideosCount = videoGroups.reduce((n, g) => n + g.videos.length, 0);
  const primaryVideo = videoGroups.find((g) => g.key === 'trailer')?.videos[0] || videoGroups.flatMap((g) => g.videos)[0] || null;

  const authorRatingByUserId = new Map(movie.ratings.map((r) => [r.userId, r.value]));

  const reviewAuthorIds = Array.from(new Set(movie.reviews.map((r) => r.authorId)));
  const [reviewLikes, commentLikes, postLikes, newsLikes] = await Promise.all([
    prisma.like.findMany({
      where: { review: { authorId: { in: reviewAuthorIds } } },
      select: { value: true, review: { select: { authorId: true } } }
    }),
    prisma.like.findMany({
      where: { comment: { userId: { in: reviewAuthorIds } } },
      select: { value: true, comment: { select: { userId: true } } }
    }),
    prisma.like.findMany({
      where: { post: { authorId: { in: reviewAuthorIds } } },
      select: { value: true, post: { select: { authorId: true } } }
    }),
    prisma.like.findMany({
      where: { news: { authorId: { in: reviewAuthorIds } } },
      select: { value: true, news: { select: { authorId: true } } }
    })
  ]);
  const authorKarmaByUserId = new Map<string, number>();
  const addKarma = (userId: string | undefined, value: number) => {
    if (!userId) return;
    authorKarmaByUserId.set(userId, (authorKarmaByUserId.get(userId) || 0) + value);
  };
  reviewLikes.forEach((l) => addKarma(l.review?.authorId, l.value));
  commentLikes.forEach((l) => addKarma(l.comment?.userId, l.value));
  postLikes.forEach((l) => addKarma(l.post?.authorId, l.value));
  newsLikes.forEach((l) => addKarma(l.news?.authorId, l.value));

  const sortedReviews = [...movie.reviews].sort((a, b) => {
    if (sortMode === 'karma') {
      return (authorKarmaByUserId.get(b.authorId) || 0) - (authorKarmaByUserId.get(a.authorId) || 0);
    }
    if (sortMode === 'likes') {
      const aLikes = a.likes.filter((l) => l.value === 1).length;
      const bLikes = b.likes.filter((l) => l.value === 1).length;
      return bLikes - aLikes;
    }
    if (sortMode === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (sortMode === 'rating') {
      const aRating = authorRatingByUserId.get(a.authorId) || 0;
      const bRating = authorRatingByUserId.get(b.authorId) || 0;
      return bRating - aRating;
    }
    // newest
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const genres = (movie.genres || '').split(',').map((g) => g.trim()).filter(Boolean);
  const cast = (movie.cast || '').split(',').map((c) => c.trim()).filter(Boolean);
  const crewNames = [movie.director, movie.screenplay, movie.cinematography, movie.music]
    .filter(Boolean)
    .flatMap((v) => (v as string).split(',').map((x) => x.trim()));
  const allNames = Array.from(new Set([...cast, ...crewNames]));
  const people = allNames.length
    ? await prisma.person.findMany({ where: { name: { in: allNames } }, select: { name: true, slug: true } })
    : [];
  const slugByName = new Map(people.map((p) => [p.name, p.slug]));
  const embed = movie.trailerUrl ? youtubeVideoId(movie.trailerUrl) : null;

  // Pre každého herca: profilová fotka, miesto pôvodu a top 3 najlepšie hodnotené filmy,
  // v ktorých na našom webe hral (dopĺňa sa to automaticky, ako pribúdajú nové filmy).
  const castDetails = await getCastDetails(cast);

  const [discussionComments, isFollowingDiscussion] = await Promise.all([
    prisma.comment.findMany({
      where: { movieId: movie.id, parentId: null },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, role: true, avatar: true } },
        likes: true,
        replies: {
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { name: true, role: true, avatar: true } }, likes: true }
        }
      }
    }),
    viewerId
      ? prisma.movieDiscussionFollow
          .findUnique({ where: { userId_movieId: { userId: viewerId, movieId: movie.id } } })
          .then((f) => !!f)
      : false
  ]);
  const discussionCommentsSerialized = discussionComments.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    replies: c.replies.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  }));

  const top5Reviews = [...movie.reviews]
    .sort((a, b) => b.likes.filter((l) => l.value === 1).length - a.likes.filter((l) => l.value === 1).length)
    .slice(0, 5);

  function renderReviewCard(review: (typeof top5Reviews)[number], withComments: boolean) {
    if (!movie) return null;
    return (
      <div>
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <Link href={`/profile/${review.author.id}`} className="flex items-center gap-2 font-semibold text-ink hover:text-accent">
            {review.author.avatar ? (
              <img src={review.author.avatar} alt={review.author.name} className="w-7 h-7 rounded-full object-cover" />
            ) : (
              <IconUser className="w-5 h-5" />
            )}
            {displayUserName(review.author.name, t)}
          </Link>
          {review.author.role === 'ADMIN' && <CriticBadge size="w-4 h-4" label={false} />}
          {authorRatingByUserId.has(review.authorId) && (
            <StarRating rating={authorRatingByUserId.get(review.authorId)!} size="w-4 h-4" />
          )}
          <span className="text-xs text-muted flex items-center gap-1.5 ml-auto">
            <IconClock className="w-3.5 h-3.5" />
            {new Date(review.createdAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>

        <div className="mb-3">
          <ExpandableReviewBody html={mdToHtml(review.body)} plainText={review.body} />
        </div>

        {review.authorId !== viewerId && (
          <div className="flex items-center gap-3 mb-3">
            <ReactionButtons
              target={{ reviewId: review.id }}
              initialMyValue={review.likes.find((l) => l.userId === viewerId)?.value || 0}
              initialLikeCount={review.likes.filter((l) => l.value === 1).length}
              initialDislikeCount={review.likes.filter((l) => l.value === -1).length}
            />
          </div>
        )}

        {(isAdmin || review.authorId === viewerId) && (
          <ReviewActions id={review.id} movieSlug={movie.slug} showEdit={review.authorId !== viewerId} />
        )}

        {withComments && (
          <CollapsibleReviewComments
            reviewId={review.id}
            totalCount={review.comments.reduce((n, c) => n + 1 + c.replies.length, 0)}
            comments={review.comments.map((c) => ({
              ...c,
              createdAt: new Date(c.createdAt).toISOString(),
              replies: c.replies.map((r) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() }))
            }))}
            viewerId={viewerId}
            isAdmin={isAdmin}
          />
        )}
      </div>
    );
  }

  // Online sledovanie: veľké tlačidlo „Přehrát online“ priamo na profile
  // (rovnako ako v appke), obsah sa otvorí v okne.
  const hasOnline = ONLINE_WATCHING_ENABLED && (!!movie.watchUrl || seasons.some((s) => s.episodes.some((e) => e.onlineUrl)));
  const onlineContent = (
      <>
        {!viewerId && !settings?.onlineFreeForAll ? (
          <p className="text-sm text-muted">
            {t('movie.online_prihlasenie')}{' '}
            <Link href="/login" className="text-accent font-semibold hover:underline">{t('movie.prihlas_sa')}</Link>.
          </p>
        ) : !isMember ? (
          <div className="border border-line rounded-xl p-5 bg-surface flex items-center gap-4">
            <img src="/golden-ticket-badge.svg" alt="" width={36} height={36} className="flex-none" />
            <div>
              <p className="text-sm font-semibold text-ink">Online sledování je dostupné jen pro Golden Ticket členy.</p>
              <Link href="/nastavenia/clenstvo" className="text-accent text-sm font-semibold hover:underline">
                Zjistit více o členství →
              </Link>
            </div>
          </div>
        ) : movie.contentType === 'Seriál' && seasons.length > 0 && (movie.watchUrl || seasons.some((s) => s.episodes.some((e) => e.onlineUrl))) ? (
          <OnlineEpisodeBrowser
            seasons={seasons.map((s) => ({
              number: s.number,
              year: s.year,
              released: s.released,
              episodes: s.episodes.map((e) => ({
                number: e.number,
                title: e.title,
                onlineImage: e.onlineImage,
                onlineUrl: e.onlineUrl,
                watched: watchedEpisodeIds.has(e.id)
              }))
            }))}
            watchUrl={movie.watchUrl || ''}
            isTv={isTv}
          />
        ) : movie.watchUrl ? (
          <a
            href={movie.watchUrl}
            {...(isTv ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
            className="relative block max-w-2xl aspect-video rounded-xl overflow-hidden bg-night group"
          >
            <div
              className="absolute inset-0 bg-cover bg-center group-hover:scale-[1.03] transition-transform duration-300"
              style={movie.onlineImage ? { backgroundImage: `url('${movie.onlineImage}')` } : undefined}
            />
            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors flex items-center justify-center">
              <span className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                <IconPlay className="w-6 h-6 ml-1 text-night" />
              </span>
            </div>
          </a>
        ) : null}
        <ReportOnlineButton movieId={movie.id} isLoggedIn={!!viewerId} />
      </>
  );


  // ---------------------------------------------------------------------------
  // Nový profil filmu (components/film/FilmProfile.tsx) — postavený okolo
  // recenzie kritika. Komunitné časti (hodnotenie, recenzie divákov, diskusia)
  // zostávajú pod ním.
  // ---------------------------------------------------------------------------
  const splitNames = (v: string | null | undefined) => (v || '').split(',').map((x) => x.trim()).filter(Boolean);
  const stripMd = (md: string) =>
    md
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[#*_>`~]/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  const money = (v: bigint | number | null | undefined) => {
    if (v === null || v === undefined) return null;
    const n = Number(v);
    if (!n) return null;
    return n >= 1e9
      ? `$${(n / 1e9).toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} mld.`
      : `$${Math.round(n / 1e6).toLocaleString('cs-CZ')} mil.`;
  };

  const criticReview = [...movie.reviews]
    .filter((r) => r.author.role === 'ADMIN')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  const criticRating: number | null = criticReview ? ((authorRatingByUserId.get(criticReview.authorId) as number | undefined) ?? null) : null;
  const criticParagraphs = criticReview
    ? criticReview.body
        .split(/\n\s*\n/)
        .map(stripMd)
        .filter(Boolean)
    : [];
  const firstSentence = (criticParagraphs[0] || '').match(/^.{20,220}?[.!?](\s|$)/)?.[0]?.trim() || null;

  const ratingBuckets = [5, 4, 3, 2, 1].map((star) => movie.ratings.filter((r) => Math.ceil(r.value) === star).length);
  const backdropPhoto = primaryVideo ? `https://i.ytimg.com/vi/${primaryVideo.youtubeId}/maxresdefault.jpg` : movie.photos[0]?.thumbnail || null;

  const facts: { label: string; value: string }[] = [];
  if (movieReleaseDate) facts.push({ label: 'Premiéra v ČR', value: movieReleaseDate.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' }) });
  if (movie.distributor) facts.push({ label: 'Distributor', value: movie.distributor });
  const budgetLabel = !isVodOnly ? money(effectiveBudget) : null;
  if (budgetLabel) facts.push({ label: 'Rozpočet', value: budgetLabel });
  const boxLabel = !isVodOnly ? money(effectiveBoxOffice) : null;
  if (boxLabel) facts.push({ label: 'Tržby celosvětově', value: boxLabel });
  if (movie.ageRating) facts.push({ label: 'Přístupnost', value: movie.ageRating });

  const profile: FilmProfileData = {
    slug: movie.slug,
    title: movie.title,
    originalTitle: movie.originalTitle,
    contentType: movie.contentType,
    year: displayYear,
    runtimeMinutes: movie.runtimeMinutes,
    genres: genres.map((g) => valueLabel(g)),
    countries: splitNames(movie.countries).map((c) => valueLabel(c)),
    poster: movie.poster,
    backdrop: backdropPhoto,
    synopsis: movie.synopsis,
    director: splitNames(movie.director),
    screenplay: splitNames(movie.screenplay),
    cinematography: splitNames(movie.cinematography),
    music: splitNames(movie.music),
    cast: castDetails.slice(0, 12).map((c) => ({ name: c.name, photo: c.photo, role: null, slug: c.slug })),
    facts,
    trailer: primaryVideo ? { thumb: `https://i.ytimg.com/vi/${primaryVideo.youtubeId}/hqdefault.jpg`, url: `https://www.youtube.com/watch?v=${primaryVideo.youtubeId}` } : null,
    critic:
      criticReview && criticRating !== null
        ? {
            author: displayUserName(criticReview.author.name, t),
            authorAvatar: criticReview.author.avatar,
            publishedAt: new Date(criticReview.createdAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }),
            rating: criticRating,
            verdict: firstSentence || '',
            paragraphs: criticParagraphs,
            pullQuote: null,
            pros: [],
            cons: []
          }
        : null,
    audience: movie.ratings.length > 0 || percent !== null ? { percent: percent ?? 0, count: movie.ratings.length, distribution: ratingBuckets } : null,
    news: relatedNews.slice(0, 4).map((n) => ({
      slug: n.slug,
      title: n.title,
      image: n.coverImage,
      date: new Date(n.createdAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' })
    })),
    similar: [],
    seasons: seasons.map((s) => ({ number: s.number, episodes: s.episodeCount, year: s.year ? String(s.year) : null }))
  };

  const otherReviews = sortedReviews.filter((r) => r.id !== criticReview?.id);

  return (
    <div className="kr pb-4">
      <script
        nonce={(await headers()).get('x-nonce') ?? undefined}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: movieJsonLd({
            title: movie.title,
            slug: movie.slug,
            synopsis: movie.synopsis,
            poster: movie.poster,
            year: movie.year,
            contentType: movie.contentType,
            director: movie.director,
            cast: movie.cast,
            percent,
            ratingCount: movie.ratings.length
          })
        }}
      />
      {!movie.approved && (
        <div className="max-w-[1080px] mx-auto px-4 sm:px-5 pt-4">
          <div className="bg-amber-50 border border-amber-300 text-amber-800 text-sm font-semibold rounded px-4 py-3">{t('movie.caka_na_schvalenie')}</div>
        </div>
      )}
      <FilmProfile
        f={profile}
        actions={
          <MovieQuickActionsBar
            movieId={movie.id}
            movieSlug={movie.slug}
            movieTitle={movie.title}
            movieYear={movie.year}
            myReviewId={myReview?.id || null}
            myReviewBody={myReview?.body || ''}
            myReviewRating={myRating?.value || 0}
            initialInWatchlist={isInWatchlist}
            initialInFavorites={isInFavorites}
            isLoggedIn={!!viewerId}
          />
        }
        main={
          <>
            {movie.contentType === 'Seriál' && seasons.length > 0 && (
              <section className="mt-12" aria-label="Série">
                <SectionHead>Série a epizody</SectionHead>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {seasons.map((s) => (
                    <Link
                      key={s.id}
                      href={`/movie/${movie.slug}/sezona/${s.number}`}
                      className="flex items-center gap-2 px-4 h-11 rounded-[4px] border border-[#dcdbdb] text-[14.5px] hover:border-black transition-colors"
                    >
                      <span className="font-bold">{s.number}. série</span>
                      {s.year && <span className="kr-muted">· {s.year}</span>}
                      <span className="kr-muted">· {s.episodeCount} epizod</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-12" aria-label="Recenze diváků">
              <div className="flex items-end justify-between gap-3 border-b-[3px] border-black pb-2">
                <h2 className="kr-h2 !text-[28px] sm:!text-[32px]">Recenze diváků {otherReviews.length > 0 && <span className="kr-muted font-semibold">({otherReviews.length})</span>}</h2>
                {otherReviews.length > 1 && <ReviewSortSelect movieSlug={movie.slug} sortMode={sortMode} />}
              </div>
              {otherReviews.length === 0 ? (
                <p className="mt-4 text-[15px] kr-muted">Zatím žádné recenze diváků.</p>
              ) : (
                <div className="divide-y divide-[color:var(--kr-rule)]">
                  {otherReviews.map((r) => (
                    <div key={r.id} className="py-5">
                      {renderReviewCard(r, true)}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-12" aria-label="Diskuze">
              <SectionHead>Diskuze</SectionHead>
              <div className="mt-4">
                <MovieDiscussionSection
                  movieId={movie.id}
                  comments={discussionCommentsSerialized}
                  viewerId={viewerId}
                  isAdmin={isAdmin}
                  isFollowing={isFollowingDiscussion}
                />
              </div>
            </section>

            {movie.photos.length > 0 && (
              <section className="mt-12" aria-label="Galerie">
                <SectionHead>Galerie</SectionHead>
                <div className="mt-4">
                  <MovieGallery movieId={movie.id} photos={movie.photos} noHeading />
                </div>
              </section>
            )}
          </>
        }
        side={
          <>
            <div>
              <SectionHead>Moje hodnocení</SectionHead>
              <div className="mt-4">
                {isUpcoming ? (
                  <p className="text-[14px] kr-muted">
                    Premiéra {movieReleaseDate!.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}.
                  </p>
                ) : viewerId ? (
                  <MovieRatingWidget movieId={movie.id} initialValue={myRating?.value || 0} />
                ) : (
                  <p className="text-[14px] kr-muted">
                    <Link href="/login" className="font-bold text-black underline">Přihlas se</Link> a ohodnoť {movie.contentType === 'Seriál' ? 'seriál' : 'film'}.
                  </p>
                )}
              </div>
            </div>
            {viewerId && (
              <div>
                <MovieNoteBox movieId={movie.id} initialBody={myNote?.body || ''} />
              </div>
            )}
            <MoviePremieresBox ageRating={movie.ageRating} premieres={movie.premiereDates} />
            <MovieLinksBox
              links={movie.links.map((l) => ({
                id: l.linkTypeId,
                name: l.linkType.name,
                icon: l.linkType.icon,
                color: l.linkType.color,
                url: l.url
              }))}
            />
            {movie.tmdbId && <SimilarMoviesBox tmdbId={movie.tmdbId} mediaType={movie.contentType === 'Seriál' ? 'tv' : 'movie'} />}
          </>
        }
      />

      {isAdmin && <AdminQuickEditButton movieId={movie.id} />}
      {isAdmin && <AdminQuickDeleteButton movieId={movie.id} movieTitle={movie.title} />}
    </div>
  );
}
