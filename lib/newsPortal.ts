import { newsIdsByDate, byIds } from '@/lib/newsOrder';
import { prisma } from '@/lib/prisma';
import { publishedNewsFilterForMember } from '@/lib/publishedFilter';
import { readingTime } from '@/lib/markdown';
import { sharpImage } from '@/lib/imageQuality';

// ---------------------------------------------------------------------------
// Spravodajský portál KrálFilmu.cz — údaje pre úvodnú stránku a hlavičku.
// Web je čisto spravodajský: všetci návštevníci vidia zverejnené zprávy
// hneď (bez náskoku pre členov).
// ---------------------------------------------------------------------------

export const newsVisible = () => publishedNewsFilterForMember(true);
const img = (url: string | null, w: number) => (url ? sharpImage(url, w) || url : null);

export type PortalItem = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  image: string | null;
  imageLarge: string | null;
  publishedAt: string;
  minutes: number;
  comments: number;
};

const SELECT = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  body: true,
  coverImage: true,
  createdAt: true,
  publishAt: true,
  _count: { select: { comments: true } }
} as const;

function toItem(n: {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body: string;
  coverImage: string | null;
  createdAt: Date;
  publishAt: Date | null;
  _count: { comments: number };
}): PortalItem {
  return {
    id: n.id,
    slug: n.slug,
    title: n.title,
    summary: n.summary || '',
    image: img(n.coverImage, 480),
    imageLarge: img(n.coverImage, 1200),
    publishedAt: (n.publishAt && n.publishAt < new Date() ? n.publishAt : n.createdAt).toISOString(),
    minutes: readingTime(n.body),
    comments: n._count.comments
  };
}

// Najnovšie zprávy (zoradené podľa času zverejnenia).
export async function loadLatestNews(skip: number, take: number): Promise<PortalItem[]> {
  const ids = await newsIdsByDate(newsVisible(), skip, take);
  const rows = await prisma.newsPost.findMany({ where: { id: { in: ids } }, select: { ...SELECT, id: true } });
  return byIds(rows, ids).map(toItem);
}

export async function countNews(): Promise<number> {
  return prisma.newsPost.count({ where: newsVisible() });
}

// Najčítanejšie za posledných `hours` hodín (podľa záznamov ArticleView).
export async function loadMostReadNews(hours: number, take = 6,englishIds?:string[]): Promise<PortalItem[]> {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  const counts = await prisma.articleView.groupBy({
    by: ['targetId'],
    where: { targetType: 'news', ...(englishIds?{targetId:{in:englishIds}}:{}), createdAt: { gte: since } },
    _count: { targetId: true },
    orderBy: [{ _count: { targetId: 'desc' } },{targetId:'asc'}],
    take: take * 2
  });
  if (!counts.length) return [];
  const order = new Map(counts.map((c, i) => [c.targetId, i]));
  const rows = await prisma.newsPost.findMany({ where: { id: { in: counts.map((c) => c.targetId) }, ...newsVisible() }, select: SELECT });
  return rows
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .slice(0, take)
    .map(toItem);
}

// Úvodná stránka: hlavná zpráva, 4 ďalšie hlavné, potom časová os a najčítanejšie.
export async function loadNewsPortal() {
  const [latest, total, mostReadDay, mostReadWeek, reviews] = await Promise.all([
    loadLatestNews(0, 35),
    countNews(),
    loadMostReadNews(24).catch(() => []),
    loadMostReadNews(24 * 7).catch(() => []),
    loadCriticReviews(8).catch(() => [])
  ]);
  return {
    lead: latest[0] || null,
    top: latest.slice(1, 5),
    stream: latest.slice(5),
    total,
    mostRead: mostReadDay.length >= 3 ? mostReadDay : mostReadWeek,
    reviews
  };
}

// Najnovší titulok pre pás „Právě teď“ v hlavičke.
export async function loadBreaking(): Promise<{ slug: string; title: string; publishedAt: string } | null> {
  const [id] = await newsIdsByDate(newsVisible(), 0, 1);
  const n = id ? await prisma.newsPost.findUnique({ where: { id }, select: { slug: true, title: true, createdAt: true, publishAt: true } }) : null;
  if (!n) return null;
  return { slug: n.slug, title: n.title, publishedAt: (n.publishAt && n.publishAt < new Date() ? n.publishAt : n.createdAt).toISOString() };
}

// ---------------------------------------------------------------------------
// Recenzie kritika (autori s rolou ADMIN) — pre úvodnú stránku a profil filmu.
// ---------------------------------------------------------------------------
export type CriticReview = {
  id: string;
  excerpt: string;
  rating: number | null; // 0,5–5 hviezd
  publishedAt: string;
  author: { name: string; avatar: string | null };
  movie: { slug: string; title: string; year: string | null; poster: string | null; contentType: string; genre: string | null };
};

const plainText = (md: string) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_>`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);

export async function loadCriticReviews(take = 8): Promise<CriticReview[]> {
  const rows = await prisma.review.findMany({
    where: { author: { role: 'ADMIN' }, seasonId: null, episodeId: null, movie: { approved: true } },
    orderBy: { createdAt: 'desc' },
    take,
    select: {
      id: true,
      body: true,
      createdAt: true,
      authorId: true,
      movieId: true,
      author: { select: { name: true, avatar: true } },
      movie: { select: { slug: true, title: true, year: true, poster: true, contentType: true, genres: true } }
    }
  });
  if (!rows.length) return [];
  const ratings = await prisma.rating.findMany({
    where: { seasonId: null, episodeId: null, OR: rows.map((r) => ({ movieId: r.movieId, userId: r.authorId })) },
    select: { movieId: true, userId: true, value: true }
  });
  const rBy = new Map(ratings.map((r) => [`${r.movieId}:${r.userId}`, r.value]));
  return rows.map((r) => ({
    id: r.id,
    excerpt: cut(plainText(r.body), 220),
    rating: rBy.get(`${r.movieId}:${r.authorId}`) ?? null,
    publishedAt: r.createdAt.toISOString(),
    author: { name: r.author.name, avatar: img(r.author.avatar, 64) },
    movie: {
      slug: r.movie.slug,
      title: r.movie.title,
      year: r.movie.year,
      poster: img(r.movie.poster, 360),
      contentType: r.movie.contentType,
      genre: (r.movie.genres || '').split(',').map((g) => g.trim()).filter(Boolean)[0] || null
    }
  }));
}
