import { newsIdsByDate, byIds } from '@/lib/newsOrder';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { publishedNewsFilterForMember } from '@/lib/publishedFilter';
import { readingTime } from '@/lib/markdown';
import { sharpImage } from '@/lib/imageQuality';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Novinky' };

// Archív Novinky — schválený návrh č. 3: veľký článok + 2 bočné karty, potom „Starší novinky“ s veľkými dátumami.
const FIRST_PAGE = 13;
const PAGE_SIZE = 12;
const TZ = 'Europe/Prague';
const img = (url: string | null, w: number) => (url ? sharpImage(url, w) || url : null);

export default async function AllNewsPage(props: { searchParams: Promise<{ page?: string; tag?: string }> }) {
  const sp = await props.searchParams;
  const tag = sp?.tag?.trim() || null;
  const filter = { ...publishedNewsFilterForMember(true), ...(tag ? { tags: { has: tag } } : {}) };

  const total = await prisma.newsPost.count({ where: filter });
  const totalPages = Math.max(1, 1 + Math.ceil(Math.max(0, total - FIRST_PAGE) / PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, Number(sp?.page) || 1));
  const skip = page === 1 ? 0 : FIRST_PAGE + (page - 2) * PAGE_SIZE;
  const take = page === 1 ? FIRST_PAGE : PAGE_SIZE;

  const ids = await newsIdsByDate(filter, skip, take);
  const rows0 = await prisma.newsPost.findMany({
    where: { id: { in: ids } },
    select: { id: true, slug: true, title: true, summary: true, body: true, coverImage: true, createdAt: true, publishAt: true, tags: true, _count: { select: { comments: true } } }
  });
  const rows = byIds(rows0, ids);
  const news = rows.map((n) => {
    const at = n.publishAt && n.publishAt < new Date() ? n.publishAt : n.createdAt;
    return {
      id: n.id,
      href: `/news/${n.slug}`,
      title: n.title,
      summary: n.summary,
      cover: n.coverImage,
      tag: (n.tags.find((x) => x && x.trim().length > 1) || 'Novinka').replace(/[-_]+/g, ' '),
      day: at.toLocaleDateString('cs-CZ', { day: 'numeric', timeZone: TZ }),
      month: at.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric', timeZone: TZ }).replace(/^\d+\.\s*/, ''),
      date: at.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }),
      minutes: readingTime(n.body),
      comments: n._count.comments
    };
  });
  const top = page === 1 ? news.slice(0, 3) : [];
  const list = page === 1 ? news.slice(3) : news;
  const q = (p: number) => `/novinky?${new URLSearchParams({ ...(tag ? { tag } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <div className="kf kf-nw">
      <div className="kf-w">
        <div className="kf-ph kf-nw-ph">
          <h1>{tag ? tag : 'Novinky'}</h1>
          <p>{tag ? <>Novinky se štítkem „{tag}“ · <Link href="/novinky">Všechny novinky</Link></> : 'Zprávy ze světa filmu a seriálů od redakce KrálFilmu.'}</p>
        </div>

        {news.length === 0 && <p className="kf-empty">Zatím žádné novinky.</p>}

        {top.length > 0 && (
          <div className="kf-nw-top">
            {top.map((n, i) => (
              <Link key={n.id} href={n.href} className={`kf-nw-card ${i === 0 ? 'big' : ''}`}>
                {n.cover && <img src={img(n.cover, i === 0 ? 1400 : 800)!} alt="" loading={i === 0 ? 'eager' : 'lazy'} />}
                <div>
                  <span className="kf-tag">{n.tag}</span>
                  <h2>{n.title}</h2>
                  {i === 0 && n.summary && <p>{n.summary}</p>}
                  <small>{n.date} · {n.minutes} min čtení</small>
                </div>
              </Link>
            ))}
          </div>
        )}

        {list.length > 0 && (
          <section className="kf-nw-old">
            <div className="kf-sh"><h2>{page === 1 ? 'Starší novinky' : `Novinky – strana ${page}`}</h2></div>
            {list.map((n) => (
              <Link key={n.id} href={n.href} className="kf-nw-row">
                <span className="d"><b>{n.day}</b>{n.month}</span>
                <div className="t">
                  <small>{n.tag}</small>
                  <h3>{n.title}</h3>
                  {n.summary && <p>{n.summary}</p>}
                  <em>{n.minutes} min čtení{n.comments ? ` · ${n.comments} komentářů` : ''}</em>
                </div>
                {n.cover ? <img src={img(n.cover, 480)!} alt="" loading="lazy" /> : <span className="ph" />}
              </Link>
            ))}
          </section>
        )}

        {totalPages > 1 && (
          <nav className="kf-pager" aria-label="Stránky">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
              .map((p) => (
                <Link key={p} href={q(p)} aria-current={p === page ? 'page' : undefined}>{p}</Link>
              ))}
          </nav>
        )}
      </div>
    </div>
  );
}
