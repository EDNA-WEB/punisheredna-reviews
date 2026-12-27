import type { Prisma } from '@prisma/client';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { youtubeVideoId } from '@/lib/markdown';
import { sharpImage } from '@/lib/imageQuality';
import { languageRank, languageLabel } from '@/lib/studioTrailers';
import TrailerButton from '@/components/article/TrailerButton';
import styles from '@/components/ed/Trailers.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Filmové a seriálové trailery', description: 'Nové i starší filmové trailery. Vyhledejte film a přehrajte si ukázku.' };
const size = 18;
const labels = { all: 'Všechny verze', dub: 'CZ dabing', sub: 'CZ titulky' };

export default async function Archive({ searchParams }: {
  searchParams: Promise<{ q?: string; lang?: string; page?: string; type?:string; sort?: string }>
}) {
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.trim().slice(0,100) : '';
  const lang = params.lang === 'dub' || params.lang === 'sub' ? params.lang : 'all';
  const type = params.type==='film' || params.type==='tv' ? params.type : 'all';
  const sort = params.sort === 'asc' ? 'asc' : 'desc';
  const contains = { contains: q, mode: 'insensitive' as const };
  const where: Prisma.MovieVideoWhereInput = {
    category: 'trailer', episodeId: null,
    movie: { approved: true, contentType: {in:type==='all'?['Film','Seriál']:[type==='tv'?'Seriál':'Film']}, ...(q ? { OR: [{ title: contains }, { originalTitle: contains }] } : {}) },
    OR: [{ url: { contains: 'youtube.com/' } }, {url: { contains: 'youtu.be/' }}],
    ...(lang !== 'all' ? { title: { endsWith: labels[lang], mode: 'insensitive' } } : {})
  };
  const count = await prisma.movieVideo.count({where});
  const pages = Math.max(1, Math.ceil(count/size));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.page) || 1)));
  const rows = await prisma.movieVideo.findMany({
    where, orderBy: [{ createdAt: sort }, { id: 'asc' }], skip: (page-1)*size, take: size,
    select: { id:true, title:true, url:true, createdAt:true, previewImage:true,
      season:{select:{number:true}}, movie:{select:{contentType:true,title:true, slug:true, year:true}} }
  });
  const href = (n: number) => '/trailery?' + new URLSearchParams({ q, lang, type, sort, page: String(n) });
  return (
    <div className={styles.archive}>
      <div className={styles.bar}>
        <h1>Trailery</h1>
        <Link href="/">← Na úvod</Link>
      </div>
      <form className={styles.filters} action="/trailery" method="get">
        <input name="q" type="search" maxLength={100} defaultValue={q} placeholder="Hledat film nebo seriál…" aria-label="Název filmu nebo seriálu" />
        <select name="type" aria-label="Typ titulu" defaultValue={type}>
          <option value="all">Vše</option><option value="film">Filmy</option><option value="tv">Seriály</option>
        </select>
        <select name="lang" aria-label="Jazyk traileru" defaultValue={lang}>
          {Object.entries(labels).map(([v,label])=><option key={v} value={v}>{label}</option>)}
        </select>
        <select name="sort" aria-label="Řazení" defaultValue={sort}>
          <option value="desc">Od nejnovějších</option>
          <option value="asc">Od nejstarších</option>
        </select>
        <button type="submit">Hledat</button>
      </form>
      <div className={styles.summary}>
        <span>Počet trailerů · {count.toLocaleString('cs-CZ')}</span>
        {(q || type !== 'all' || lang !== 'all' || sort !== 'desc') && <Link href="/trailery">Zrušit filtry ×</Link>}
      </div>
      {!count && <p>Nenašli jsme žádný trailer. Zkuste jiný název nebo zrušte filtry.</p>}
      <div className={styles.grid}>
        {rows.map(v => {
          const id = youtubeVideoId(v.url);
          if (!id) return null;
          const language = languageLabel(languageRank(v.title)).slice(3);
          const name = v.movie.title + (v.season ? ' · '+v.season.number+'. série' : v.movie.contentType==='Seriál'?' · Seriál':'');
          const title = [name, language].filter(Boolean).join(' · ');
          return <article key={v.id}>
            <TrailerButton youtubeId={id} title={title} className={styles.play}>
              <img loading="lazy" src={v.previewImage ? sharpImage(v.previewImage,400) : 'https://img.youtube.com/vi/'+id+'/hqdefault.jpg'} alt="" />
              <span aria-hidden="true">▶</span>
              {language && <strong>{language}</strong>}
            </TrailerButton>
            <h2><Link href={'/movie/'+v.movie.slug+(v.season?'/sezona/'+v.season.number:'')}>{name}</Link></h2>
            <small>{v.movie.year && v.movie.year+' · '}<time dateTime={v.createdAt.toISOString()}>{v.createdAt.toLocaleDateString('cs-CZ',{timeZone:'Europe/Prague'})}</time></small>
          </article>;
        })}
      </div>
      {pages > 1 && <nav aria-label="Stránky trailerů" className={styles.pages}>
        {page>1 && <Link href={href(page-1)}>← Zpět</Link>}
        <span>{page} / {pages}</span>
        {page<pages && <Link href={href(page+1)}>Další →</Link>}
      </nav>}
    </div>
  );
}
