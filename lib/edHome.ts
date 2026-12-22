import { prisma } from '@/lib/prisma';
import { newsVisible, loadCriticReviews, loadMostReadNews } from '@/lib/newsPortal';
import { sharpImage } from '@/lib/imageQuality';
import { getHeroTrailers, getUpcomingPremieres } from '@/lib/homeData';
import { getTop10 } from '@/lib/top10';
import { getWeekendBoxOffice } from '@/lib/weekendBoxOffice';
import { displayUserName } from '@/lib/deletedUser';
import type { EdHomeData, EdStory } from '@/components/ed/EdHome';

// ---------------------------------------------------------------------------
// Údaje titulnej strany redakčného webu KrálFilmu.cz (components/ed/EdHome).
// Každá časť je samostatná — keď niečo zlyhá, sekcia sa len nezobrazí.
// ---------------------------------------------------------------------------

const img = (url: string | null | undefined, w: number) => (url ? sharpImage(url, w) || url : null);
const TZ = 'Europe/Prague';
const longDate = (d: Date) => d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
const shortDate = (d: Date) => d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: TZ });
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: TZ });

function kickerFor(n: { tags: string[]; movie: { contentType: string } | null }) {
  const tag = n.tags.find((t) => t && t.trim().length > 1);
  if (tag) return tag.trim();
  if (n.movie?.contentType === 'Seriál') return 'Seriály';
  if (n.movie) return 'Filmy';
  return 'Zprávy';
}

const t = (name: string | null | undefined) => displayUserName(name || '', () => 'Smazaný uživatel');

export async function loadEdHome(): Promise<EdHomeData> {
  const [newsRaw, reviews, trailers, premieres, top10, weekend, mostRead] = await Promise.all([
    prisma.newsPost
      .findMany({
        where: newsVisible(),
        orderBy: { createdAt: 'desc' },
        take: 12,
        select: {
          slug: true,
          title: true,
          summary: true,
          coverImage: true,
          tags: true,
          createdAt: true,
          publishAt: true,
          author: { select: { name: true } },
          movie: { select: { contentType: true } }
        }
      })
      .catch(() => []),
    loadCriticReviews(8).catch(() => []),
    getHeroTrailers(true, null).catch(() => []),
    getUpcomingPremieres(8, true).catch(() => []),
    getTop10(null).catch(() => ({ items: [], updatedAt: null })),
    getWeekendBoxOffice().catch(() => null),
    loadMostReadNews(24 * 7, 3).catch(() => [])
  ]);

  const stories: (EdStory & { at: number })[] = newsRaw.map((n) => {
    const at = n.publishAt && n.publishAt < new Date() ? n.publishAt : n.createdAt;
    return {
      href: `/news/${n.slug}`,
      kicker: kickerFor(n),
      title: n.title,
      dek: n.summary || null,
      image: img(n.coverImage, 1400),
      author: t(n.author?.name),
      date: longDate(at),
      time: shortDate(at),
      at: at.getTime()
    };
  });

  // „Nejnovější“ = zprávy aj recenzie kritika podľa času.
  const reviewFeed = reviews.map((r) => ({
    href: `/movie/${r.movie.slug}`,
    kicker: 'Recenze',
    title: `${r.movie.title}: ${r.excerpt.split(/(?<=[.!?])\s/)[0].slice(0, 110)}`,
    image: null,
    date: '',
    time: shortDay(r.publishedAt),
    at: new Date(r.publishedAt).getTime()
  }));
  const feed = [...stories, ...reviewFeed].sort((a, b) => b.at - a.at).slice(0, 8);

  const box = weekend && weekend.entries?.length ? weekend.entries.slice(0, 5) : [];
  const trending: EdHomeData['trending'] = [];
  if (reviews[0]) trending.push({ href: `/movie/${reviews[0].movie.slug}`, kicker: 'Recenze', title: `${reviews[0].movie.title}: ${reviews[0].excerpt.split(/(?<=[.!?])\s/)[0].slice(0, 90)}` });
  if (box[0]) trending.push({ href: '/box-office', kicker: 'Box Office', title: `${box[0].title} vede víkendové tržby${box[0].grossLabel ? ` s ${box[0].grossLabel}` : ''}` });
  if (mostRead[0] && trending.length < 3) trending.push({ href: `/news/${mostRead[0].slug}`, kicker: 'Nejčtenější', title: mostRead[0].title });
  if (premieres.length >= 2 && trending.length < 3) trending.push({ href: '/kino', kicker: 'V kinech', title: `${premieres[0].title} a ${premieres[1].title}: co jde brzy do kin` });

  const fmtWeekend = () => {
    if (!weekend?.weekendStart || !weekend?.weekendEnd) return 'Poslední víkend, USA';
    const a = new Date(weekend.weekendStart);
    const b = new Date(weekend.weekendEnd);
    return `Víkend ${a.getDate()}.–${b.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' })}, USA`;
  };

  return {
    trending: trending.length === 3 ? trending : [],
    lead: stories[0] || null,
    stories: stories.slice(1, 4),
    feed,
    reviews: reviews.slice(0, 4).map((r) => ({
      href: `/movie/${r.movie.slug}`,
      title: r.movie.title,
      image: img(r.movie.poster, 600),
      score10: r.rating !== null ? Math.round(r.rating * 2) : 0,
      verdict: r.excerpt,
      author: t(r.author?.name),
      meta: r.movie.year || ''
    })),
    videos: trailers.slice(0, 4).map((v) => ({ href: v.movie?.slug ? `/movie/${v.movie.slug}` : `https://www.youtube.com/watch?v=${v.youtubeId}`, title: v.title, image: v.image })),
    boxOffice: box.length ? { label: fmtWeekend(), items: box.map((e) => ({ rank: e.rank, title: e.title, weekend: e.grossLabel || '–', total: e.totalLabel || '–', weeks: e.weeks })) } : null,
    premieres: premieres.slice(0, 4).map((p) => ({ href: `/movie/${p.slug}`, title: p.title, image: img(p.poster, 400), badge: [new Date(p.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: TZ }), p.genre].filter(Boolean).join(' · ') })),
    top10: top10.items.slice(0, 10).map((m) => ({ href: `/movie/${m.slug}`, title: m.title, image: img(m.poster, 120) }))
  };
}
