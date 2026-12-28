import { Chevron, PlayIcon } from '@/components/ed/TrailerIcons';
import type { Prisma } from '@prisma/client';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { youtubeVideoId } from '@/lib/markdown';
import { sharpImage } from '@/lib/imageQuality';
import { languageRank, languageLabel } from '@/lib/studioTrailers';
import TrailerButton from '@/components/article/TrailerButton';
import styles from '@/components/ed/Trailers.module.css';



const size = 18;
const labels = { all: 'Všechny verze', dub: 'CZ dabing', sub: 'CZ titulky' };

export default async function TrailerArchive(props: { searchParams: Promise<{ q?: string; lang?: string; page?: string; type?:string; sort?: string }> } & {en?:boolean}) {
  const en=!!props.en;
  const params = await props.searchParams;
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
      season:{select:{number:true}}, movie:{select:{contentType:true,originalTitle:true,title:true, slug:true, year:true}} }
  });
  const base=en?'/en/trailers':'/trailery';
  const href = (n: number) => base+'?' + new URLSearchParams({ q, lang, type, sort, page: String(n) });
  return (
    <div className={styles.archive}>
      <div className={styles.bar}>
        <h1>{en?"Trailers":"Trailery"}</h1>
        <Link href={en?'/en':'/'}><Chevron back /> {en?"Home":"Na úvod"}</Link>
      </div>
      <form className={styles.filters} action={base} method="get">
        <input name="q" type="search" maxLength={100} defaultValue={q} placeholder={en?"Search…":"Hledat…"} aria-label={en?"Movie or TV show title":"Název filmu nebo seriálu"} />
        <button type="submit" aria-label={en?"Search":"Hledat"}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5 5"/></svg>
        </button>
        <details className={styles.options}>
          <summary>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>
            </svg>
            {en?"Filters":"Filtry"} {[lang!=='all',type!=='all',sort!=='desc'].filter(Boolean).length || ''}
          </summary>
          <div>
        <select name="type" aria-label={en?"Type":"Typ titulu"} defaultValue={type}>
          <option value="all">{en?"All":"Vše"}</option><option value="film">{en?"Movies":"Filmy"}</option><option value="tv">{en?"TV shows":"Seriály"}</option>
        </select>
        <select name="lang" aria-label={en?"Trailer language":"Jazyk traileru"} defaultValue={lang}>
          {Object.entries(labels).map(([v,label])=><option key={v} value={v}>{en?v==='all'?'All versions':v==='dub'?'Czech dubbing':'Czech subtitles':label}</option>)}
        </select>
        <select name="sort" aria-label={en?"Sort":"Řazení"} defaultValue={sort}>
          <option value="desc">{en?"Newest first":"Od nejnovějších"}</option>
          <option value="asc">{en?"Oldest first":"Od nejstarších"}</option>
        </select>
        <button type="submit">{en?"Apply filters":"Použít filtry"}</button>
          </div>
        </details>
      </form>
      <div className={styles.summary}>
        <span>{en?'Trailers':'Počet trailerů'} · {count.toLocaleString(en?'en-GB':'cs-CZ')}</span>
        {(q || type !== 'all' || lang !== 'all' || sort !== 'desc') && <Link href={base}>{en?"Clear filters ×":"Zrušit filtry ×"}</Link>}
      </div>
      {!count && <p>{en?"No trailers found. Try a different title or clear the filters.":"Nenašli jsme žádný trailer. Zkuste jiný název nebo zrušte filtry."}</p>}
      <div className={styles.grid}>
        {rows.map(v => {
          const id = youtubeVideoId(v.url);
          if (!id) return null;
          const language = en?(/CZ dabing$/i.test(v.title||'')?'Czech dub':/CZ titulky$/i.test(v.title||'')?'Czech subtitles':''):languageLabel(languageRank(v.title)).slice(3);
          const name = en?(v.movie.originalTitle||v.movie.title)+(v.season?' · Season '+v.season.number:v.movie.contentType==='Seriál'?' · TV show':''):v.movie.title + (v.season ? ' · '+v.season.number+'. série' : v.movie.contentType==='Seriál'?' · Seriál':'');
          const title = [name, language].filter(Boolean).join(' · ');
          return <article key={v.id}>
            <TrailerButton youtubeId={id} title={title} className={styles.play}>
              <img loading="lazy" src={v.previewImage ? sharpImage(v.previewImage,400) : 'https://img.youtube.com/vi/'+id+'/hqdefault.jpg'} alt="" />
              <PlayIcon />
              {language && <strong>{language}</strong>}
            </TrailerButton>
            <h2><Link href={en?'/en/movie/'+v.movie.slug:'/movie/'+v.movie.slug+(v.season?'/sezona/'+v.season.number:'')}>{name}</Link></h2>
            <small>{v.movie.year && v.movie.year+' · '}<time dateTime={v.createdAt.toISOString()}>{v.createdAt.toLocaleDateString(en?'en-GB':'cs-CZ',{timeZone:'Europe/Prague'})}</time></small>
          </article>;
        })}
      </div>
      {pages > 1 && <nav aria-label={en?"Trailer pages":"Stránky trailerů"} className={styles.pages}>
        {page>1 && <Link href={href(page-1)}><Chevron back /> {en?"Back":"Zpět"}</Link>}
        <span>{page} / {pages}</span>
        {page<pages && <Link href={href(page+1)}>{en?'Next':'Další'} <Chevron /></Link>}
      </nav>}
    </div>
  );
}
