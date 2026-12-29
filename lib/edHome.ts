import {recordJob} from './jobHealth';
import { after } from 'next/server';
import {refreshChart} from './chartSync';
import { newsIdsByDate, byIds } from '@/lib/newsOrder';
import { prisma } from '@/lib/prisma';
import { newsVisible, loadMostReadNews } from '@/lib/newsPortal';
import { sharpImage } from '@/lib/imageQuality';
import { homeTrailers } from './homeTrailers';
import { getUpcomingPremieres } from '@/lib/homeData';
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

function kickerFor(n: { tags: string[]; movie: { contentType: string } | null }) {
  const tag = n.tags.find((t) => t && t.trim().length > 1);
  if (tag) return tag.trim().replace(/[-_]+/g, ' ');
  if (n.movie?.contentType === 'Seriál') return 'Seriály';
  if (n.movie) return 'Filmy';
  return 'Novinky';
}

const t = (name: string | null | undefined) => displayUserName(name || '', () => 'Smazaný uživatel');

export async function loadEdHome(englishIds?:string[]): Promise<EdHomeData> {
  const [newsRaw, trailers, premieres, top10, weekend, mostRead, day, month] = await Promise.all([
    newsIdsByDate({...newsVisible(),...(englishIds?{id:{in:englishIds}}:{})}, 0, 27)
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
          _count: { select: { comments: true } },
          movie: { select: { contentType: true } }
        }
      }).then((rows) => byIds(rows, ids)))
      .catch(() => []),
    homeTrailers(12).catch(error => { console.error('[home trailers]', error); return []; }),
    getUpcomingPremieres(24).catch(() => []),
    getTop10(null).catch(() => ({ items: [], updatedAt: null })),
    getWeekendBoxOffice().catch(() => null),
    ...[168,24,720].map(hours=>loadMostReadNews(hours,5,englishIds).catch(()=>[]))
  ]);

  if(process.env.VERCEL_ENV==='production'&&(!top10.updatedAt||Date.now()-Date.parse(top10.updatedAt)>=21600000||top10.items.length<10)){
    after(async()=>{try{await refreshChart()}catch(error){await recordJob('imdb','error','Obnova žebříčku selhala');console.error('[IMDb refresh]',error)}});
  }
  const stories: (EdStory & { at: number })[] = newsRaw.map((n, index) => {
    const at = n.publishAt && n.publishAt < new Date() ? n.publishAt : n.createdAt;
    return {
      href: `/news/${n.slug}`,
      kicker: kickerFor(n),
      comments: n._count.comments,
      title: n.title,
      dek: n.summary || null,
      image: img(n.coverImage, index === 0 ? 720 : 260),
      author: t(n.author?.name),
      date: longDate(at),
      time: shortDate(at),
      at: at.getTime()
    };
  });

  const feed = stories.slice(1);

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
    popularDay:day.map(({slug,title})=>({href:'/news/'+slug,title})),
    popularMonth:month.map(({slug,title})=>({href:'/news/'+slug,title})),
    popular: mostRead.map(({ slug, title }) => ({ href: `/news/${slug}`, title })),
    lead: stories[0] || null,
    stories: stories.slice(5, 9),
    feed,
    videos: trailers,
    boxOffice: box.length ? { label: fmtWeekend(), items: box.map((e) => {
      const m = e.movie ? moneyOf.get(e.movie.id) : null;
      const ret = returnStatus(m?.boxOffice ? Number(m.boxOffice) : null, m?.budget ? Number(m.budget) : null, e.weeks === 1);
      return { rank: e.rank, title: e.title, href: e.movie ? `/movie/${e.movie.slug}` : '/box-office', poster: img(e.poster, 200), weekend: e.grossLabel || '–', total: e.totalLabel || '–', weeks: e.weeks, ret };
    }) } : null,
    premieres: premieres.map((p) => ({ href: `/movie/${p.slug}`, title: p.title, image: img(p.poster, 400), date: p.date, meta: p.genre || null, badge: new Date(p.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: TZ }) })),
    chartDate:top10.updatedAt,
    top10: top10.items.slice(0, 10).map((m) => ({ rank:m.rank,move:m.move,href: `/movie/${m.slug}`, title: m.title, image: img(m.poster, 160), meta: [m.year, m.contentType].filter(Boolean).join(' · '), badge: m.percent !== null && m.percent !== undefined ? `${m.percent} %` : null }))
  };
}
