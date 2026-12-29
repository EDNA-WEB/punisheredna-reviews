import {libraryTotals} from '@/lib/libraryTotals';
import {usableName} from '@/lib/seriesLanguage';
import SeriesHub from './SeriesHub';
import {englishGenre} from '@/lib/englishLabels';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { sharpImage } from '@/lib/imageQuality';
import { valueLabel } from '@/lib/valueLabels';

// Databáza filmov / seriálov — schválený návrh č. 3 (tmavý, filtre vľavo: Stav / Žánr / Rok, mriežka plagátov).
const GENRES = ['Akčný', 'Dobrodružný', 'Animovaný', 'Komédia', 'Krimi', 'Dráma', 'Fantasy', 'Horor', 'Mysteriózny', 'Romantický', 'Sci-Fi', 'Thriller', 'Vojnový', 'Dokumentárny', 'Rodinný'];
const STATES = [
  { key: '', label: 'Vše' },
  { key: 'v-kinech', label: 'V kinech' },
  { key: 'pripravujeme', label: 'Připravujeme' },
  { key: 'novinky', label: 'Nové (posledních 12 měsíců)' }
];
const STEP = 30;
const img = (u: string | null, w: number) => (u ? sharpImage(u, w) || u : null);

type SP = {view?:string; q?:string; stav?: string; zanr?: string; rok?: string; n?: string };

export default async function Catalogue({ kind, base, sp }: { kind: 'Film' | 'Seriál'; base: string; sp: SP }) {
  const en=base.startsWith('/en/');
  const genre=(name:string)=>en?englishGenre(name):valueLabel(name);
  const term=en&&typeof sp.q==='string'?sp.q.slice(0,100):'';
  const isSeries = kind === 'Seriál';
  const now = new Date();
  const stav = STATES.some((s) => s.key === sp.stav) ? sp.stav || '' : '';
  const zanr = GENRES.includes(sp.zanr || '') ? sp.zanr! : '';
  const rok = /^\d{4}$/.test(sp.rok || '') ? sp.rok! : '';
  const take = Math.min(300, Math.max(STEP, Number(sp.n) || STEP));

  const where: any = { approved: true, contentType: isSeries ? 'Seriál' : { not: 'Seriál' } };
  if(term)where.OR=['title','originalTitle'].map(field=>({[field]:{contains:term,mode:'insensitive'}}));
  if (zanr) where.genres = { contains: zanr };
  if (rok) where.year = { startsWith: rok };
  if (stav === 'v-kinech') where.releaseDate = { lte: now, gte: new Date(now.getTime() - 60 * 86400000) };
  if (stav === 'pripravujeme') where.releaseDate = { gt: now };
  if (stav === 'novinky') where.releaseDate = { lte: now, gte: new Date(now.getTime() - 365 * 86400000) };

  const [counts,total, rows] = await Promise.all([
    isSeries?libraryTotals():null,
    prisma.movie.count({ where }).catch(() => 0),
    prisma.movie
      .findMany({
        where,
        orderBy: isSeries&& !stav ? [{tmdbVoteCount:{sort:'desc',nulls:'last'}},{tmdbPopularity:{sort:'desc',nulls:'last'}}] : stav === 'pripravujeme' ? [{ releaseDate: 'asc' }] : [{ releaseDate: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        take,
        select: { id: true, slug: true, originalTitle:true,title: true, poster: true, year: true, genres: true, releaseDate: true }
      })
      .catch(() => [])
  ]);

  const years = Array.from({ length: 8 }, (_, i) => String(now.getFullYear() + 1 - i));
  const q = (o: Partial<SP>) => {
    const m = { stav, zanr, rok, ...o };
    const p = new URLSearchParams();
    if(term)p.set('q',term);
    if (m.stav) p.set('stav', m.stav);
    if (m.zanr) p.set('zanr', m.zanr);
    if (m.rok) p.set('rok', m.rok);
    if (o.n) p.set('n', o.n);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  const word = isSeries ? (total === 1 ? 'seriál' : total < 5 ? 'seriály' : 'seriálů') : total === 1 ? 'film' : total < 5 ? 'filmy' : 'filmů';

  const Filter = ({ title, items }: { title: string; items: { label: string; href: string; on: boolean }[] }) => (
    <div className="kf-cat-f">
      <h4>{title}</h4>
      {items.map((it) => (
        <Link key={it.href + it.label} href={it.href} aria-current={it.on ? 'true' : undefined}>
          <i aria-hidden="true" />
          {it.label}
        </Link>
      ))}
    </div>
  );

  return (
    <div className="kf kf-dark kf-cat">
      <div className="kf-w">
        <div className="kf-ph">
          <h1>{en?isSeries?'TV Shows':'Movies':isSeries ? 'Seriály' : 'Filmy'}</h1>
          <p>
            {en?total.toLocaleString('en-GB')+' titles in the KrálFilmu database':total.toLocaleString('cs-CZ')+' '+word+' v databázi KrálFilmu'+(zanr || rok || stav ? ' podle zvolených filtrů' : '')}{counts?'':'.'}
            {counts&&<> · {counts.seasons.toLocaleString(en?'en-GB':'cs-CZ')} {en?'seasons':'sérií'} · {counts.episodes.toLocaleString(en?'en-GB':'cs-CZ')} {en?'episodes':'epizod'}</>}
          </p>
        </div>
        {isSeries&&!term&&!stav&&!rok&&!zanr&&<SeriesHub en={en} view={sp.view}/>}
        <div id="catalog" className="kf-cat-lay">
          <aside className="kf-cat-side">
            {en&&<form style={{display:'flex',marginBottom:18}}><input name="q" defaultValue={term} aria-label="Search titles" placeholder="Search titles" style={{width:'100%',minWidth:0,padding:8,background:'#292932',color:'white'}}/><button className="kf-btn">Go</button></form>}
            <Filter title={en?'Status':'Stav'} items={STATES.map((s,i) => ({ label: en?['All','In cinemas','Coming soon','Last 12 months'][i]:s.label, href: q({ stav: s.key }), on: s.key === stav }))} />
            <Filter title={en?'Genre':'Žánr'} items={[{ label: en?'All genres':'Všechny žánry', href: q({ zanr: '' }), on: !zanr }, ...GENRES.map((g) => ({ label: genre(g), href: q({ zanr: g }), on: g === zanr }))]} />
            <Filter title={en?'Year':'Rok'} items={[{ label: en?'All years':'Všechny roky', href: q({ rok: '' }), on: !rok }, ...years.map((y) => ({ label: y, href: q({ rok: y }), on: y === rok }))]} />
          </aside>
          <div>
            {rows.length === 0 ? (
              <p className="kf-empty">{en?'No matching titles.':'Pro zvolené filtry jsme nic nenašli.'}</p>
            ) : (
              <div className="kf-grid kf-cat-grid">
                {rows.map((m) => {
                  const up = m.releaseDate && new Date(m.releaseDate) > now;
                  return (
                    <Link key={m.id} href={`${en?'/en':''}/movie/${m.slug}`} className="kf-pc">
                      <div className="pi">
                        {m.poster && <img src={img(m.poster, 342)!} alt="" loading="lazy" />}
                        {up && <span className="bd v">{new Date(m.releaseDate!).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })}</span>}
                      </div>
                      <b>{isSeries?usableName(en?m.originalTitle:m.title)||usableName(m.title)||usableName(m.originalTitle)||(en?'TV show':'Seriál'):en?m.originalTitle||m.title:m.title}</b>
                      <small>{[m.year, (m.genres || '').split(',').map((g) => genre(g.trim())).filter(Boolean)[0]].filter(Boolean).join(' · ')}</small>
                    </Link>
                  );
                })}
              </div>
            )}
            {rows.length < total && (
              <div className="kf-more">
                <Link href={q({ n: String(take + STEP) })} className="kf-btn" scroll={false}>
                  {en?'Load more':'Načíst další '+(isSeries?'seriály':'filmy')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
