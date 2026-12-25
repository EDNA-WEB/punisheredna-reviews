import { newsIdsByDate, byIds } from '@/lib/newsOrder';
import { prisma } from '@/lib/prisma';
import { newsVisible, loadCriticReviews } from '@/lib/newsPortal';
import { getWeekendBoxOffice } from '@/lib/weekendBoxOffice';

export type EdTrending = {
  topics: { label: string; href: string }[];
  boxOffice: { title: string; href: string; gross: string | null } | null;
};

// Lišta „V kurzu“ v hlavičke: témy z najnovších recenzií a zpráv + víťaz víkendového Box Office.
export async function loadEdTrending(): Promise<EdTrending> {
  const [reviews, news, weekend] = await Promise.all([
    loadCriticReviews(4).catch(() => []),
    newsIdsByDate(newsVisible(), 0, 8)
      .then(async (ids) => byIds(await prisma.newsPost.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true, tags: true, movie: { select: { slug: true, title: true } } } }), ids))
      .catch(() => []),
    getWeekendBoxOffice().catch(() => null)
  ]);

  const topics: EdTrending['topics'] = [];
  const seen = new Set<string>();
  const add = (label: string | null | undefined, href: string) => {
    const l = (label || '').trim();
    const key = l.toLocaleLowerCase('cs');
    if (!l || l.length > 32 || seen.has(key) || topics.length >= 6) return;
    seen.add(key);
    topics.push({ label: l, href });
  };

  // Striedame recenzie a zprávy, aby boli zastúpené oboje.
  for (let i = 0; i < 8; i++) {
    const r = reviews[i];
    if (r) add(r.movie.title, `/movie/${r.movie.slug}`);
    const n = news[i];
    if (n) {
      if (n.movie) add(n.movie.title, `/movie/${n.movie.slug}`);
      else add(n.tags?.[0], `/news/${n.slug}`);
    }
  }

  const top = weekend?.entries?.[0];
  const boxOffice = top
    ? { title: top.title, href: top.movie ? `/movie/${top.movie.slug}` : '/box-office', gross: top.grossLabel }
    : null;

  return { topics, boxOffice };
}
