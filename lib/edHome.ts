import { newsIdsByDate, byIds } from '@/lib/newsOrder';
import { prisma } from '@/lib/prisma';
import { newsVisible, loadMostReadNews } from '@/lib/newsPortal';
import { sharpImage } from '@/lib/imageQuality';
import { getHeroTrailers, getUpcomingPremieres } from '@/lib/homeData';
import { getTop10 } from '@/lib/top10';
import { getWeekendBoxOffice } from '@/lib/weekendBoxOffice';
import { displayUserName } from '@/lib/deletedUser';
import type { EdHomeData, EdStory } from '@/components/ed/EdHome';
import { returnStatus } from '@/lib/kfReturn';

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
  if (tag) return tag.trim().replace(/[-_]+/g, ' ');
  if (n.movie?.contentType === 'Seriál') return 'Seriály';
  if (n.movie) return 'Filmy';
  return 'Novinky';
}

const t = (name: string | null | undefined) => displayUserName(name || '', () => 'Smazaný uživatel');

export async function loadEdHome(): Promise<EdHomeData> {
  const [newsRaw, reviews, trailers, premieres, top10, weekend, mostRead] = await Promise.all([
    newsIdsByDate(newsVisible(), 0, 12)
      .then((ids) => prisma.newsPost.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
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
      }).then((rows) => byIds(rows, ids)))
      .catch(() => []),
    Promise.resolve([] as any[]),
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

  const feed = stories.slice(0, 8);

  const box = weekend && weekend.entries?.length ? weekend.entries.slice(0, 5) : [];
  // Rozpočet a celosvetové tržby filmov z víkendového rebríčka → návratnosť.
  const ids = box.map((e) => e.movie?.id).filter(Boolean) as string[];
  const money = ids.length
    ? await prisma.movie.findMany({ where: { id: { in: ids } }, select: { id: true, budget: true, boxOffice: true } }).catch(() => [])
    : [];
  const moneyOf = new Map(money.map((m) => [m.id, m]));

  const fmtWeekend = () => {
    if (!weekend?.weekendStart || !weekend?.weekendEnd) return 'Poslední víkend, USA';
    const a = new Date(weekend.weekendStart);
    const b = new Date(weekend.weekendEnd);
    return `Víkend ${a.getDate()}.–${b.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' })}, USA`;
  };

  return {
    trending: [],
    lead: stories[0] || null,
    stories: stories.slice(1, 4),
    feed,
    reviews: [],
    videos: trailers.slice(0, 4).map((v) => ({ href: v.movie?.slug ? `/movie/${v.movie.slug}` : `https://www.youtube.com/watch?v=${v.youtubeId}`, title: v.title, image: v.image })),
    boxOffice: box.length ? { label: fmtWeekend(), items: box.map((e) => {
      const m = e.movie ? moneyOf.get(e.movie.id) : null;
      const ret = returnStatus(m?.boxOffice ? Number(m.boxOffice) : null, m?.budget ? Number(m.budget) : null, e.weeks === 1);
      return { rank: e.rank, title: e.title, href: e.movie ? `/movie/${e.movie.slug}` : '/box-office', poster: img(e.poster, 200), weekend: e.grossLabel || '–', total: e.totalLabel || '–', weeks: e.weeks, ret };
    }) } : null,
    premieres: premieres.slice(0, 4).map((p) => ({ href: `/movie/${p.slug}`, title: p.title, image: img(p.poster, 400), date: p.date, meta: p.genre || null, badge: new Date(p.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: TZ }) })),
    top10: top10.items.slice(0, 10).map((m, i) => ({ href: `/movie/${m.slug}`, title: m.title, image: img(m.poster, i < 3 ? 500 : 160), meta: [m.year, m.contentType].filter(Boolean).join(' · '), badge: m.percent !== null && m.percent !== undefined ? `${m.percent} %` : null }))
  };
}
