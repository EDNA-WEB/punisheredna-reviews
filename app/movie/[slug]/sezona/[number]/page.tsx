import {headers} from 'next/headers';
import {englishSeason} from '@/lib/englishSeason';
import { ONLINE_WATCHING_ENABLED } from '@/lib/onlineFeature';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { detectTvMode } from '@/lib/tvMode';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { computePercent, scoreColorStyle } from '@/lib/rating';
import { getCastDetails } from '@/lib/castDetails';
import { mdToHtml, youtubeVideoId } from '@/lib/markdown';
import { displayUserName } from '@/lib/deletedUser';
import EntityRatingWidget from '@/components/EntityRatingWidget';
import WatchedEyeToggle from '@/components/WatchedEyeToggle';
import YouTubeSubtitlePlayer from '@/components/YouTubeSubtitlePlayer';
import SeasonEpisodeQuickActionsBar from '@/components/SeasonEpisodeQuickActionsBar';
import FlagCZ from '@/components/FlagCZ';
import RatingDistributionChart from '@/components/RatingDistributionChart';
import SeasonNoteBox from '@/components/SeasonNoteBox';
import TagsBox from '@/components/TagsBox';
import AirDateBox from '@/components/AirDateBox';
import AdminQuickEditButton from '@/components/AdminQuickEditButton';
import MovieTabsSection from '@/components/MovieTabsSection';
import MovieGoToTabButton from '@/components/MovieGoToTabButton';
import MovieGallery from '@/components/MovieGallery';
import MovieVideoTabs from '@/components/MovieVideoTabs';
import OnlineEpisodeBrowser from '@/components/OnlineEpisodeBrowser';
import PersonNameList from '@/components/PersonNameList';
import ReactionButtons from '@/components/ReactionButtons';
import ExpandableReviewBody from '@/components/ExpandableReviewBody';
import CollapsibleReviewComments from '@/components/CollapsibleReviewComments';
import MovieDiscussionSection from '@/components/MovieDiscussionSection';
import { IconUser, IconClock, IconChevronLeft, IconChevronRight } from '@/components/Icons';
import CriticBadge from '@/components/CriticBadge';
import StarRating from '@/components/StarRating';

import { valueLabel, valueListLabel } from '@/lib/valueLabels';
export const dynamic = 'force-dynamic';

const t = (k: string) => k;

export async function generateMetadata(props: { params: Promise<{ slug: string; number: string }> }): Promise<Metadata> {
  const { params } = { ...props, params: await props.params };
  const movie = await prisma.movie.findUnique({ where: { slug: params.slug }, select: { title: true, poster: true } });
  if (!movie) return {};
  const title = `${movie.title} — Séria ${params.number}`;
  const description = `Hodnocení, recenze a epizody série ${params.number} seriálu ${movie.title} na KrálFilmu.cz.`;
  return {
    title,
    description,
    openGraph: { title, description, images: movie.poster ? [{ url: movie.poster }] : undefined }
  };
}

export default async function SeasonPage(props: { params: Promise<{ slug: string; number: string }> }) {
  const { params } = { ...props, params: await props.params };
  const en=(await headers()).get('x-pathname')?.startsWith('/en/')||false;
  const session = await getServerSession(authOptions);
  const viewerId = (session?.user as any)?.id;
  const viewer = viewerId ? await prisma.user.findUnique({ where: { id: viewerId }, select: { membershipUntil: true } }) : null;
  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' }, select: { onlineFreeForAll: true } });
  const isMember = settings?.onlineFreeForAll || !!(viewer?.membershipUntil && viewer.membershipUntil > new Date());
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const isTv = await detectTvMode();

  const movie = await prisma.movie.findUnique({
    where: { slug: params.slug },
    include: {
      photos: { where: { episodeId: null }, orderBy: { order: 'asc' }, select: { id: true, thumbnail: true } },
      trivia: { orderBy: { order: 'asc' } },
      premiereDates: { select: { distributor: true }, orderBy: { createdAt: 'asc' }, take: 1 }
    }
  });
  if (!movie || (en&&!movie.approved)) return notFound();
  const base=(en?'/en/movie/':'/movie/')+movie.slug;
  const seasonPath=base+(en?'/season/':'/sezona/');
  const episodePath=en?'/episode/':'/epizoda/';
  const distributorName = movie.premiereDates[0]?.distributor || null;

  const season = await prisma.season.findUnique({
    where: { movieId_number: { movieId: movie.id, number: Number(params.number) } },
    include: {
      episodes: { orderBy: { number: 'asc' }, include: { ratings: true } },
      videos: { where: { episodeId: null }, orderBy: { order: 'asc' }, include: { subtitles: { orderBy: { startTime: 'asc' } } } },
      photos: { where: { episodeId: null }, orderBy: { order: 'asc' } },
      ratings: { where: { episodeId: null } },
      reviews: {
        where: { episodeId: null },
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true, avatar: true, role: true, membershipUntil: true } },
          likes: true,
          comments: {
            where: { parentId: null },
            orderBy: { createdAt: 'asc' },
            include: {
              user: { select: { name: true, role: true, avatar: true } },
              likes: true,
              replies: { orderBy: { createdAt: 'asc' }, include: { user: { select: { name: true, role: true, avatar: true } }, likes: true } }
            }
          }
        }
      }
    }
  });
  if (!season) return notFound();
  if(en){
    const details=await englishSeason(movie.tmdbId,season.number);
    movie.title=movie.originalTitle||movie.title;
    season.synopsis=details?.overview||null;
    for(const entry of season.episodes)entry.title=details?.episodes?.find(e=>e.episode_number===entry.number)?.name||entry.title;
  }

  const watchedEpisodeIds = viewerId
    ? new Set(
        (
          await prisma.watchedEpisode.findMany({
            where: { userId: viewerId, episode: { seasonId: season.id } },
            select: { episodeId: true }
          })
        ).map((w) => w.episodeId)
      )
    : new Set<string>();
  const allEpisodesWatched = season.episodes.length > 0 && season.episodes.every((e) => watchedEpisodeIds.has(e.id));

  const [prevSeason, nextSeason] = await Promise.all([
    prisma.season.findFirst({ where: { movieId: movie.id, number: { lt: season.number } }, orderBy: { number: 'desc' }, select: { number: true, year: true } }),
    prisma.season.findFirst({ where: { movieId: movie.id, number: { gt: season.number } }, orderBy: { number: 'asc' }, select: { number: true, year: true } })
  ]);

  const people = await prisma.person.findMany({ select: { name: true, slug: true } });
  const slugByName = new Map(people.map((p) => [p.name, p.slug]));
  const cast = (movie.cast || '').split(',').map((c) => c.trim()).filter(Boolean);
  const genres = movie.genres ? movie.genres.split(',').map((g) => g.trim()) : [];

  const castDetails = await getCastDetails(cast);

  const percent = computePercent(season.ratings);
  const authorRatingByUserId = new Map(season.ratings.map((r) => [r.userId, r.value]));
  const myRating = viewerId ? season.ratings.find((r) => r.userId === viewerId)?.value || 0 : 0;

  // Odporúčané hodnotenie série = priemer vlastných hodnotení jej epizód (ak nejaké má) —
  // používateľ ho len potvrdí kliknutím, alebo dá iné.
  const myEpisodeRatings = viewerId
    ? season.episodes.flatMap((e) => e.ratings.filter((r) => r.userId === viewerId).map((r) => r.value))
    : [];
  const suggestedRating =
    myEpisodeRatings.length > 0
      ? Math.round((myEpisodeRatings.reduce((sum, v) => sum + v, 0) / myEpisodeRatings.length) * 2) / 2
      : undefined;
  const myReview = viewerId ? season.reviews.find((r) => r.authorId === viewerId) : null;
  const myRatingForActions = viewerId ? season.ratings.find((r) => r.userId === viewerId)?.value || 0 : 0;
  const isInWatchlist = viewerId
    ? !!(await prisma.watchlistItem.findUnique({ where: { userId_movieId: { userId: viewerId, movieId: movie.id } } }))
    : false;
  const isInFavorites = viewerId
    ? !!(await prisma.movieListItem.findFirst({ where: { movieId: movie.id, list: { authorId: viewerId, title: 'Obľúbené' } } }))
    : false;
  const mySeasonNote = viewerId
    ? await prisma.seasonNote.findUnique({ where: { seasonId_userId: { seasonId: season.id, userId: viewerId } } })
    : null;
  const movieTags = movie.tags
    ? movie.tags.split(',').map((tg) => tg.trim()).filter(Boolean)
    : [];

  const videoGroups = [
    { key: 'trailer', label: 'Trailery' },
    { key: 'tv_spot', label: 'TV spoty' },
    { key: 'ukazka', label: (en?"Clips":"Ukážky z filmu") }
  ].map((g) => ({
    ...g,
    videos: season.videos
      .filter((v) => v.category === g.key)
      .map((v) => ({ id: v.id, title: v.title, youtubeId: youtubeVideoId(v.url), subtitles: v.subtitles }))
      .filter((v) => v.youtubeId) as { id: string; title: string | null; youtubeId: string; subtitles: any[] }[]
  }));
  const totalVideosCount = videoGroups.reduce((n, g) => n + g.videos.length, 0);
  const primaryVideo = videoGroups.find((g) => g.key === 'trailer')?.videos[0] || videoGroups.flatMap((g) => g.videos)[0] || null;

  const [discussionComments, isFollowingDiscussion] = await Promise.all([
    prisma.comment.findMany({
      where: { movieId: movie.id, parentId: null },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, role: true, avatar: true } },
        likes: true,
        replies: { orderBy: { createdAt: 'asc' }, include: { user: { select: { name: true, role: true, avatar: true } }, likes: true } }
      }
    }),
    viewerId
      ? prisma.movieDiscussionFollow.findUnique({ where: { userId_movieId: { userId: viewerId, movieId: movie.id } } }).then((f) => !!f)
      : false
  ]);
  const discussionCommentsSerialized = discussionComments.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    replies: c.replies.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  }));

  function renderReviewCard(review: NonNullable<typeof season>['reviews'][number], withComments: boolean) {
    if (!movie || !season) return null;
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
          {authorRatingByUserId.has(review.authorId) && <StarRating rating={authorRatingByUserId.get(review.authorId)!} size="w-4 h-4" />}
          <span className="text-xs text-muted flex items-center gap-1.5 ml-auto">
            <IconClock className="w-3.5 h-3.5" />
            {new Date(review.createdAt).toLocaleDateString(en?'en-GB':'cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>

        <div className="mb-3"><ExpandableReviewBody html={mdToHtml(review.body)} plainText={review.body} /></div>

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

        {withComments && (
          <CollapsibleReviewComments
            reviewId={review.id}
            totalCount={review.comments.reduce((n, c) => n + 1 + c.replies.length, 0)}
            comments={review.comments.map((c) => ({
              ...c,
              createdAt: c.createdAt.toISOString(),
              replies: c.replies.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
            }))}
            viewerId={viewerId}
            isAdmin={isAdmin}
          />
        )}
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-[1fr_260px] gap-8 mb-8">
      <div className="min-w-0">
        <div className="sm:hidden mb-5 border border-line rounded-xl">
          <div className="bg-surface px-4 py-3 rounded-t-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href={base}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink border border-line rounded-full px-3 py-1.5 hover:border-accent hover:text-accent transition-colors"
              >
                <IconChevronLeft className="w-3.5 h-3.5" />
                {movie.title}
              </Link>
              <div className="flex items-center gap-1.5 ml-auto">
                {prevSeason ? (
                  <Link
                    href={`${seasonPath}${prevSeason.number}`}
                    aria-label={en?"Previous season":"Předchozí série"}
                    className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <IconChevronLeft className="w-4 h-4" />
                  </Link>
                ) : (
                  <span className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-line">
                    <IconChevronLeft className="w-4 h-4" />
                  </span>
                )}
                {nextSeason ? (
                  <Link
                    href={`${seasonPath}${nextSeason.number}`}
                    aria-label={en?"Next season":"Nasledujúca séria"}
                    className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <IconChevronRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <span className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-line">
                    <IconChevronRight className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
            <h1 className="font-display font-extrabold text-2xl text-ink leading-tight mt-2">{en?'Season':'Séria'} {season.number}</h1>
            {movie.originalTitle && movie.originalTitle !== movie.title && (
              <div className="flex items-center gap-1.5 mt-1">
                <FlagCZ />
                <span className="text-base font-semibold text-ink">{movie.title}</span>
              </div>
            )}
          </div>

          <div className="p-4">
            <div className={`relative flex gap-3 mb-3 w-full min-w-0 overflow-hidden ${!primaryVideo ? 'justify-center' : ''}`}>
              <div className={`relative flex-none rounded-xl overflow-hidden shadow-xl border border-line aspect-[2/3] bg-surface ${primaryVideo ? 'w-32' : 'w-44'}`}>
                {movie.poster && <img src={movie.poster} alt={movie.title} className="absolute inset-0 w-full h-full object-cover" />}
                {viewerId && season.episodes.length > 0 && (
                  <div className="absolute top-2 right-2">
                    <WatchedEyeToggle apiBase={`/api/seasons/${season.id}`} initialWatched={allEpisodesWatched} />
                  </div>
                )}
              </div>
              {primaryVideo && (
                <div className="relative flex-1 min-w-0 rounded-xl overflow-hidden border border-line bg-black aspect-video">
                  <YouTubeSubtitlePlayer videoId={primaryVideo.youtubeId} subtitles={primaryVideo.subtitles} fill />
                </div>
              )}
            </div>

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {genres.map((g) => (
                  <span key={g} className="text-xs font-semibold text-ink bg-surface border border-line px-2.5 py-1 rounded-full">
                    {valueLabel(g)}
                  </span>
                ))}
              </div>
            )}

            <div className="text-sm text-muted mb-3">{[valueListLabel(movie.countries), season.year].filter(Boolean).join(' · ')}</div>

            {!season.released && (
              <div className="inline-block bg-surface border border-line text-ink text-xs font-semibold px-3 py-1.5 rounded-full mb-3">
                {season.releaseDate ? `${en?'Release':'Vyjde'} ${season.releaseDate.toLocaleDateString(en?'en-GB':'cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}` : (en?"Not released yet":"Ještě nevyšla")}
              </div>
            )}

            <div className="space-y-1 text-sm border border-line rounded-xl p-3 bg-surface">
              {movie.director && (
                <div><span className="text-muted">{en?"Director · ":"Réžia: "}</span><span className="text-ink font-medium"><PersonNameList names={movie.director.split(',').map((x) => x.trim())} slugByName={slugByName} /></span></div>
              )}
              {movie.screenplay && (
                <div><span className="text-muted">{en?"Screenplay · ":"Scenár: "}</span><span className="text-ink font-medium"><PersonNameList names={movie.screenplay.split(',').map((x) => x.trim())} slugByName={slugByName} /></span></div>
              )}
              {movie.cinematography && (
                <div><span className="text-muted">{en?"Cinematography · ":"Kamera: "}</span><span className="text-ink font-medium"><PersonNameList names={movie.cinematography.split(',').map((x) => x.trim())} slugByName={slugByName} /></span></div>
              )}
              {movie.music && (
                <div><span className="text-muted">{en?"Music · ":"Hudba: "}</span><span className="text-ink font-medium"><PersonNameList names={movie.music.split(',').map((x) => x.trim())} slugByName={slugByName} /></span></div>
              )}
              {cast.length > 0 && (
                <div><span className="text-muted">{en?"Cast · ":"Hrajú: "}</span><span className="text-ink font-medium"><PersonNameList names={cast} slugByName={slugByName} /></span></div>
              )}
            </div>
          </div>

          <div className="px-4 pb-4">
            <SeasonEpisodeQuickActionsBar
              reviewApiBase={`/api/seasons/${season.id}`}
              reviewTitle={`${movie.title} — ${en?'Season':'Séria'} ${season.number}`}
              myReviewId={myReview?.id || null}
              myReviewBody={myReview?.body || ''}
              myReviewRating={myRatingForActions}
              movieId={movie.id}
              movieTitle={movie.title}
              movieYear={movie.year}
              initialInWatchlist={isInWatchlist}
              initialInFavorites={isInFavorites}
              isLoggedIn={!!viewerId}
            />
          </div>
        </div>

        {/* Mobil — hodnotenie + graf, hneď pod hlavičkou (rovnaký vzor ako pri profile filmu) */}
        <div className="sm:hidden mb-5 border border-line rounded-xl overflow-hidden">
          <div className="text-center py-6 px-4" style={scoreColorStyle(percent)}>
            <div className="font-display font-extrabold text-4xl leading-none">{percent === null ? '—' : `${percent}%`}</div>
            <div className="text-xs opacity-90 mt-1">{season.ratings.length} hlasov</div>
          </div>
          {season.ratings.length > 0 && (
            <div className="px-4 pt-4 pb-2 border-b border-line bg-card">
              <RatingDistributionChart values={season.ratings.map((r) => r.value)} label={en?"Rating distribution":"Rozložení hodnocení"} />
            </div>
          )}
          <div className="p-4 bg-card">
            <div className="text-xs font-bold uppercase tracking-wide text-muted mb-2">{en?"My rating":"Moje hodnocení"}</div>
            {!season.released ? (
              <p className="text-sm text-muted">{en?"Ratings and reviews open after the premiere.":"Série ještě neměla premiéru — hodnotit a psát recenze lze až po jejím vydání."}</p>
            ) : viewerId ? (
              <EntityRatingWidget apiBase={`/api/seasons/${season.id}`} initialValue={myRating} suggestedValue={suggestedRating} />
            ) : (
              <p className="text-sm text-muted">
                <Link href={en?'/en/login':'/login'} className="text-accent font-semibold hover:underline">{en?"Sign in":"Přihlas se"}</Link> {en?'to rate this season.':'a ohodnoť sériu.'}
              </p>
            )}
          </div>
        </div>

        <div className="hidden sm:block mb-4 border border-line rounded-xl p-4">
          <div className="flex gap-5 items-start">
          <div className="relative w-32 sm:w-40 flex-none rounded-xl overflow-hidden shadow-xl border border-line aspect-[2/3] bg-surface">
            <div
              className="w-full h-full bg-surface bg-cover bg-center"
              style={movie.poster ? { backgroundImage: `url('${movie.poster}')` } : undefined}
            />
            {viewerId && season.episodes.length > 0 && (
              <div className="absolute top-2 right-2">
                <WatchedEyeToggle apiBase={`/api/seasons/${season.id}`} initialWatched={allEpisodesWatched} />
              </div>
            )}
          </div>
          <div className="min-w-0 pt-1 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href={base}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink border border-line rounded-full px-3 py-1.5 hover:border-accent hover:text-accent transition-colors"
              >
                <IconChevronLeft className="w-3.5 h-3.5" />
                {movie.title}
              </Link>

              <div className="flex items-center gap-1.5 ml-auto">
                {prevSeason ? (
                  <Link
                    href={`${seasonPath}${prevSeason.number}`}
                    title={`${en?'Season':'Séria'} ${prevSeason.number}${prevSeason.year ? ` · ${prevSeason.year}` : ''}`}
                    aria-label={en?"Previous season":"Předchozí série"}
                    className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <IconChevronLeft className="w-4 h-4" />
                  </Link>
                ) : (
                  <span className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-line">
                    <IconChevronLeft className="w-4 h-4" />
                  </span>
                )}
                {nextSeason ? (
                  <Link
                    href={`${seasonPath}${nextSeason.number}`}
                    title={`${en?'Season':'Séria'} ${nextSeason.number}${nextSeason.year ? ` · ${nextSeason.year}` : ''}`}
                    aria-label={en?"Next season":"Nasledujúca séria"}
                    className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <IconChevronRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <span className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-line">
                    <IconChevronRight className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink leading-tight mt-3">
              {movie.title} — {en?'Season':'Séria'} {season.number}
            </h1>

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 my-3">
                {genres.map((g) => (
                  <span key={g} className="text-xs font-semibold text-ink bg-surface border border-line px-2.5 py-1 rounded-full">
                    {valueLabel(g)}
                  </span>
                ))}
              </div>
            )}

            <div className="text-sm text-muted mb-3">{[valueListLabel(movie.countries), season.year].filter(Boolean).join(' · ')}</div>

            {!season.released && (
              <div className="inline-block bg-surface border border-line text-ink text-xs font-semibold px-3 py-1.5 rounded-full mb-3">
                {season.releaseDate ? `${en?'Release':'Vyjde'} ${season.releaseDate.toLocaleDateString(en?'en-GB':'cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}` : (en?"Not released yet":"Ještě nevyšla")}
              </div>
            )}

            <div className="space-y-1 text-sm">
              {movie.director && (
                <div><span className="text-muted">{en?"Director · ":"Réžia: "}</span><span className="text-ink font-medium"><PersonNameList names={movie.director.split(',').map((x) => x.trim())} slugByName={slugByName} /></span></div>
              )}
              {movie.screenplay && (
                <div><span className="text-muted">{en?"Screenplay · ":"Scenár: "}</span><span className="text-ink font-medium"><PersonNameList names={movie.screenplay.split(',').map((x) => x.trim())} slugByName={slugByName} /></span></div>
              )}
              {cast.length > 0 && (
                <div><span className="text-muted">{en?"Cast · ":"Hrajú: "}</span><span className="text-ink font-medium"><PersonNameList names={cast} slugByName={slugByName} /></span></div>
              )}
            </div>
          </div>
          </div>

          <div className="w-full">
            <SeasonEpisodeQuickActionsBar
              reviewApiBase={`/api/seasons/${season.id}`}
              reviewTitle={`${movie.title} — ${en?'Season':'Séria'} ${season.number}`}
              myReviewId={myReview?.id || null}
              myReviewBody={myReview?.body || ''}
              myReviewRating={myRatingForActions}
              movieId={movie.id}
              movieTitle={movie.title}
              movieYear={movie.year}
              initialInWatchlist={isInWatchlist}
              initialInFavorites={isInFavorites}
              isLoggedIn={!!viewerId}
            />
          </div>
        </div>

        {season.synopsis && (
          <div className="mb-5">
            <h3 className="font-display font-bold text-lg text-ink mb-2">{en?"Overview":"Obsah"}</h3>
            <p className="text-[15px] text-ink leading-relaxed whitespace-pre-wrap">{season.synopsis}</p>
          </div>
        )}

        <MovieTabsSection
          primaryTabs={[
            {
              key: 'prehlad',
              label: (en?"Overview":"Přehled"),
              content: (
                <div className="space-y-8">
                  <div>
                    <div className="flex items-center justify-between bg-surface border border-line rounded-t-xl px-4 py-2.5">
                      <span className="text-sm font-bold text-ink">{en?"Reviews":"Recenze"}{season.reviews.length > 0 ? ` (${season.reviews.length})` : ''}</span>
                      {season.reviews.length > 0 && <MovieGoToTabButton tabKey="recenzie" />}
                    </div>
                    <div className="border border-t-0 border-line rounded-b-xl divide-y divide-line">
                      {season.reviews.length === 0 ? (
                        <p className="text-sm text-muted p-4">{en?"No reviews yet.":"Zatím žádná recenze."}</p>
                      ) : (
                        season.reviews.slice(0, 5).map((review) => (
                          <div key={review.id} className="p-4">{renderReviewCard(review, false)}</div>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between bg-surface border border-line rounded-t-xl px-4 py-2.5">
                      <span className="text-sm font-bold text-ink">{en?"Episodes":"Epizódy"} ({season.episodes.length})</span>
                      <MovieGoToTabButton tabKey="epizody" />
                    </div>
                    <div className="border border-t-0 border-line rounded-b-xl divide-y divide-line">
                      {season.episodes.slice(0, 5).map((e) => {
                        const epPercent = computePercent(e.ratings);
                        const code = `S${String(season.number).padStart(2, '0')}E${String(e.number).padStart(2, '0')}`;
                        return (
                          <Link
                            key={e.id}
                            href={`${seasonPath}${season.number}${episodePath}${e.number}`}
                            className="flex items-center gap-2.5 px-4 py-3 hover:bg-surface transition-colors min-w-0"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-[3px] flex-none"
                              style={{ backgroundColor: !season.released ? '#D9D9D9' : epPercent !== null ? scoreColorStyle(epPercent).backgroundColor : '#E8E7E5' }}
                            />
                            <span className="text-sm font-semibold text-ink truncate min-w-0">{e.title || `${en?'Episode':'Epizóda'} ${e.number}`}</span>
                            <span className="text-xs text-muted flex-none">({code})</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )
            },
            {
              key: 'recenzie',
              label: (en?"Reviews":"Recenze"),
              content: (
                <div>
                  <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
                    <h3 className="font-display font-bold text-xl text-ink">{en?"Reviews":"Recenze"} {season.reviews.length > 0 && `(${season.reviews.length})`}</h3>
                    {viewerId && season.released && !myReview && (
                      <Link
                        href={`/movie/${movie.slug}/sezona/${season.number}/napisat`}
                        className="text-xs font-bold text-white bg-accent px-3.5 py-1.5 rounded-full hover:bg-accent-dark whitespace-nowrap"
                      >
                        {en?"Write a review":"PRIDAŤ RECENZIU"}
                      </Link>
                    )}
                  </div>
                  {!season.released ? (
                    <p className="text-muted text-sm">{en?"Reviews open after the premiere.":"Série ještě nevyšla — recenze budou dostupné po jejím vydání."}</p>
                  ) : season.reviews.length === 0 ? (
                    <p className="text-muted text-sm">{en?"No reviews of this season yet.":"K této sérii zatím není žádná recenze."}</p>
                  ) : (
                    season.reviews.map((review, i) => (
                      <div key={review.id} className={i < season.reviews.length - 1 ? 'mb-12 pb-10 border-b border-line' : ''}>
                        {renderReviewCard(review, true)}
                      </div>
                    ))
                  )}
                </div>
              )
            },
            {
              key: 'zaujimavosti',
              label: (en?"Trivia":"Zajímavosti"),
              content:
                movie.trivia.length > 0 ? (
                  <div>
                    <h3 className="font-display font-bold text-xl text-ink mb-5">{en?"Trivia":"Zajímavosti"} ({movie.trivia.length})</h3>
                    <div className="space-y-3">
                      {movie.trivia.map((tr, i) => (
                        <div key={tr.id} className="flex gap-3 text-sm text-ink">
                          <span className="text-accent font-bold flex-none">{i + 1}.</span>
                          <p>{tr.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted">{en?"No trivia yet.":"K tomuto seriálu zatím nejsou doplněné žádné zajímavosti."}</p>
                )
            },
            {
              key: 'epizody',
              label: (en?"Episodes":"Epizódy"),
              content: (
                <div className="border border-line rounded-xl overflow-hidden divide-y divide-line">
                  {season.episodes.map((e) => {
                    const epPercent = computePercent(e.ratings);
                    const code = `S${String(season.number).padStart(2, '0')}E${String(e.number).padStart(2, '0')}`;
                    return (
                      <Link
                        key={e.id}
                        href={`${seasonPath}${season.number}${episodePath}${e.number}`}
                        className="flex items-center gap-2.5 px-4 py-3 bg-card hover:bg-surface transition-colors min-w-0"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-[3px] flex-none"
                          style={{ backgroundColor: !season.released ? '#D9D9D9' : epPercent !== null ? scoreColorStyle(epPercent).backgroundColor : '#E8E7E5' }}
                        />
                        <span className="text-sm font-semibold text-ink truncate min-w-0">{e.title || `${en?'Episode':'Epizóda'} ${e.number}`}</span>
                        <span className="text-xs text-muted flex-none">({code})</span>
                        {season.released && epPercent !== null && <span className="text-xs text-muted ml-auto flex-none">{epPercent}%</span>}
                      </Link>
                    );
                  })}
                </div>
              )
            },
            {
              key: 'videa',
              label: (en?"Videos":"Videá"),
              desktopOnly: true,
              content:
                totalVideosCount > 0 ? (
                  <MovieVideoTabs groups={videoGroups} />
                ) : (
                  <p className="text-sm text-muted">{en?"No season videos yet.":"K této sérii zatím není nahrané žádné video."}</p>
                )
            },
            {
              key: 'galeria',
              desktopOnly: true,
              label: (en?"Gallery":"Galéria"),
              content:
                movie.photos.length > 0 ? (
                  <MovieGallery movieId={movie.id} photos={season.photos} noHeading />
                ) : (
                  <p className="text-sm text-muted">{en?"No pictures yet.":"K tomuto seriálu zatím není nahraná žádná fotka."}</p>
                )
            },
            ...(ONLINE_WATCHING_ENABLED
              ? [
            {
              key: 'online',
              desktopOnly: true,
              label: 'Online',
              content: !viewerId && !settings?.onlineFreeForAll ? (
                <p className="text-sm text-muted">
                  {en?'To watch, please ':'Pro sledování filmů se musíš '}<Link href={en?'/en/login':'/login'} className="text-accent font-semibold hover:underline">{en?"Sign in":"Přihlas se"}</Link>.
                </p>
              ) : !isMember ? (
                <div className="border border-line rounded-xl p-5 bg-surface flex items-center gap-4">
                  <img src="/golden-ticket-badge.svg" alt="" width={36} height={36} className="flex-none" />
                  <div>
                    <p className="text-sm font-semibold text-ink">{en?"Online viewing is available to Golden Ticket members only.":"Online sledování je dostupné jen pro Golden Ticket členy."}</p>
                    <Link href="/nastavenia/clenstvo" className="text-accent text-sm font-semibold hover:underline">
                      {en?"Learn about membership →":"Zjistit více o členství →"}
                    </Link>
                  </div>
                </div>
              ) : !movie.watchUrl && !season.episodes.some((e) => e.onlineUrl) ? (
                <p className="text-sm text-muted">{en?"No streaming link available.":"K tomuto seriálu zatím není nastavená možnost sledování online."}</p>
              ) : (
                <OnlineEpisodeBrowser
                  seasons={[
                    {
                      number: season.number,
                      year: season.year,
                      released: season.released,
                      episodes: season.episodes.map((e) => ({
                        number: e.number,
                        title: e.title,
                        onlineImage: e.onlineImage,
                        onlineUrl: e.onlineUrl,
                        watched: watchedEpisodeIds.has(e.id)
                      }))
                    }
                  ]}
                  watchUrl={movie.watchUrl || ''}
                  isTv={isTv}
                />
              )
            }
                ]
              : []),
          ]}
          moreTabs={[
            {
              key: 'hraju',
              label: (en?"Cast":"Hrajú"),
              content:
                castDetails.length > 0 ? (
                  <div className="divide-y divide-line border-t border-line">
                    {castDetails.map((actor) => (
                      <div key={actor.name} className="flex gap-4 py-5">
                        <div className="w-16 h-16 rounded-lg bg-surface flex-none overflow-hidden">
                          {actor.photo ? (
                            <img src={actor.photo} alt={actor.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <IconUser className="w-6 h-6 text-muted" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          {actor.slug ? (
                            <Link href={`${en?'/en/person':'/osobnost'}/${actor.slug}`} className="font-display font-bold text-ink hover:text-accent transition-colors">
                              {actor.name}
                            </Link>
                          ) : (
                            <span className="font-display font-bold text-ink">{actor.name}</span>
                          )}
                          {actor.birthPlace && <div className="text-xs text-muted mt-0.5">{actor.birthPlace}</div>}

                          {actor.topMovies.length > 0 && (
                            <div className="mt-2">
                              <div className="text-xs text-muted mb-1">{en?"Top movies":"Najlepšie filmy:"}</div>
                              <div className="space-y-0.5">
                                {actor.topMovies.map((m) => (
                                  <div key={m.slug} className="flex items-center gap-1.5 text-sm">
                                    <span className="w-2 h-2 rounded-sm bg-accent flex-none" />
                                    <Link href={`${en?'/en':''}/movie/${m.slug}`} className="text-accent hover:underline">{m.title}</Link>
                                    <span className="text-muted">· {m.year}</span>
                                    {m.contentType && m.contentType !== 'Film' && <span className="text-muted">· {m.contentType}</span>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">{en?"No cast information yet.":"K tomuto seriálu zatím není doplněné obsazení."}</p>
                )
            },
            {
              key: 'diskusia',
              label: (en?"Discussion":"Diskusia"),
              content: (
                <MovieDiscussionSection
                  movieId={movie.id}
                  comments={discussionCommentsSerialized}
                  viewerId={viewerId}
                  isAdmin={isAdmin}
                  isFollowing={isFollowingDiscussion}
                />
              )
            }
          ]}
        />

        <div className="sm:hidden mt-5">
          <TagsBox tags={movieTags} />
        </div>
        <div className="sm:hidden mt-4">
          <AirDateBox date={season.releaseDate} distributor={distributorName} />
        </div>
      </div>

      <div>
        <div className="hidden sm:block border border-line rounded-xl overflow-hidden">
          <div className="text-center py-6 px-4" style={scoreColorStyle(percent)}>
            <div className="font-display font-extrabold text-4xl leading-none">{percent === null ? '—' : `${percent}%`}</div>
            <div className="text-xs opacity-90 mt-1">{season.ratings.length} hlasov</div>
          </div>
          <div className="p-4 bg-card">
            <div className="text-xs font-bold uppercase tracking-wide text-muted mb-2">{en?"My rating":"Moje hodnocení"}</div>
            {!season.released ? (
              <p className="text-sm text-muted">{en?"Ratings and reviews open after the premiere.":"Série ještě neměla premiéru — hodnotit a psát recenze lze až po jejím vydání."}</p>
            ) : viewerId ? (
              <EntityRatingWidget apiBase={`/api/seasons/${season.id}`} initialValue={myRating} suggestedValue={suggestedRating} />
            ) : (
              <p className="text-sm text-muted">
                <Link href={en?'/en/login':'/login'} className="text-accent font-semibold hover:underline">{en?"Sign in":"Přihlas se"}</Link> {en?'to rate this season.':'a ohodnoť sériu.'}
              </p>
            )}
          </div>
        </div>

        <div className="hidden sm:block mt-4">
          <TagsBox tags={movieTags} />
        </div>

        <div className="hidden sm:block mt-4">
          <AirDateBox date={season.releaseDate} distributor={distributorName} />
        </div>

        {viewerId && (
          <div className="mt-4">
            <SeasonNoteBox seasonId={season.id} initialBody={mySeasonNote?.body || ''} />
          </div>
        )}
      </div>

      {isAdmin && <AdminQuickEditButton movieId={movie.id} />}
    </div>
  );
}
