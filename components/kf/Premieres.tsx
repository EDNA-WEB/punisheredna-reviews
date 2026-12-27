import plan from '@/lib/cinema2027.json';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { getCachedKinoPremieres, getCachedVodPremieres } from '@/lib/cachedMovieData';
import { sharpImage } from '@/lib/imageQuality';
import { valueLabel } from '@/lib/valueLabels';

// V kinech / Streaming — schválený návrh č. 3 (tmavý, záložky Premiéry měsíce / Roční přehled,
// mesiace Led…Pro, mriežka plagátov s dátumom a štítkom).
const MONTHS = ['Led', 'Úno', 'Bře', 'Dub', 'Kvě', 'Čvn', 'Čvc', 'Srp', 'Zář', 'Říj', 'Lis', 'Pro'];
const MONTHS_LONG = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const img = (u: string | null, w: number) => (u ? sharpImage(u, w) || u : null);

function badge(kind: 'kino' | 'vod', date: Date, nowShowing: boolean, today: Date) {
  const d0 = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const d1 = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((d1 - d0) / 86400000);
  if (days > 0) return { text: days === 1 ? 'Zítra' : days < 5 ? `Za ${days} dny` : `Za ${days} dní`, tone: 'v' };
  if (kind === 'vod') return { text: 'Online', tone: 'a' };
  if (nowShowing || days > -45) return { text: 'V kinech', tone: 'a' };
  return null;
}

export default async function Premieres({ kind, mode, sp }: { kind: 'kino' | 'vod'; mode: 'month' | 'year'; sp: { month?: string; year?: string } }) {
  const now = new Date();
  const month = Math.min(12, Math.max(1, Number(sp.month) || now.getMonth() + 1));
  const year = Number(sp.year) || now.getFullYear();
  const start = mode === 'month' ? new Date(year, month - 1, 1) : new Date(year, 0, 1);
  const end = mode === 'month' ? new Date(year, month, 1) : new Date(year + 1, 0, 1);
  const annual = kind==='kino' && mode==='year' && year===2027;
  let waiting = annual ? plan.filter(e=>!e.date && !e.slot) : [];
  const announced = annual ? await prisma.movie.findMany({
    where:{approved:true,contentType:'Film',OR:[
      {id:{in:waiting.map(e=>'ufd27-'+e.key)}},
      {year:{in:['2025','2026','2027','2028']},OR:[
        {title:{in:waiting.flatMap(e=>[e.title,e.original]),mode:'insensitive'}},
        {originalTitle:{in:waiting.flatMap(e=>[e.title,e.original]),mode:'insensitive'}}
      ]}
    ]},select:{id:true,slug:true,title:true,originalTitle:true}
  }) : [];
  const load = kind === 'kino' ? getCachedKinoPremieres : getCachedVodPremieres;
  const { movies } = await load(start.toISOString(), end.toISOString());
  const list = (movies as any[]).filter((m) => m.releaseDate).map((m) => ({ ...m, releaseDate: new Date(m.releaseDate) }));

  if(annual) waiting=waiting.filter(e=>!list.some(m=>m.id==='ufd27-'+e.key ||
    [m.title,m.originalTitle].some(t=>t && [e.title,e.original].includes(t))));
  const base = kind === 'kino' ? '/kino' : '/vod';
  const title = kind === 'kino' ? 'V kinech' : 'Streaming';
  const sub =
    kind === 'kino'
      ? mode === 'month' ? `Kinopremiéry v ČR · ${MONTHS_LONG[month - 1]} ${year}` : `Kinopremiéry v ČR · ${year} · ${list.length} titulů`
      : mode === 'month' ? `Novinky na streamovacích službách · ${MONTHS_LONG[month - 1]} ${year}` : `Všechny online premiéry roku ${year}`;

  const card = (m: any) => {
    const b = badge(kind, m.releaseDate, !!m.nowShowing, now);
    const g = (m.genres || '').split(',').map((x: string) => valueLabel(x.trim())).filter(Boolean)[0];
    return (
      <Link key={m.id} href={`/movie/${m.slug}`} className="kf-pc kf-prem-card">
        <div className="pi">
          {m.poster ? <img src={img(m.poster, 342)!} alt="" loading="lazy" /> : <span className="cinema-missing">{m.title}</span>}
          <span className="kf-prem-date">{m.releaseDate.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })}</span>
          {b && <span className={`bd ${b.tone === 'v' ? 'v' : ''}`}>{b.text}</span>}
        </div>
        <b>{m.title}</b>
        <small>{[m.year, g].filter(Boolean).join(' · ')}</small>
      </Link>
    );
  };

  const byMonth = new Map<number, any[]>();
  if (mode === 'year') for (const m of list) { const k = m.releaseDate.getMonth(); byMonth.set(k, [...(byMonth.get(k) || []), m]); }

  return (
    <div className="kf kf-dark kf-prem">
      <div className="kf-w">
        <div className="kf-ph"><h1>{title}</h1><p>{sub}</p></div>
        <div className="kf-prem-bar">
          <nav className="kf-pills" aria-label="Přehled">
            <Link href={`${base}?month=${month}&year=${year}`} aria-current={mode === 'month' ? 'page' : undefined}>Premiéry měsíce</Link>
            <Link href={`${base}/rocny-prehlad?year=${year}`} aria-current={mode === 'year' ? 'page' : undefined}>Roční přehled</Link>
          </nav>
          <div className="kf-prem-years">
            <Link href={mode === 'month' ? `${base}?month=${month}&year=${year - 1}` : `${base}/rocny-prehlad?year=${year - 1}`} aria-label="Předchozí rok">‹</Link>
            <b>{year}</b>
            <Link href={mode === 'month' ? `${base}?month=${month}&year=${year + 1}` : `${base}/rocny-prehlad?year=${year + 1}`} aria-label="Další rok">›</Link>
          </div>
        </div>
        {kind==='kino' && <nav className="cinema-nav" aria-label="Rok premiéry">
          {[2026,2027,2028].map(y=><Link key={y} href={'/kino/rocny-prehlad?year='+y} aria-current={mode==='year' && year===y?'page':undefined}>{y}</Link>)}
          {annual && <a href="#bez-data">Bez termínu ({waiting.length})</a>}
        </nav>}
        {mode === 'month' && (
          <nav className="kf-months" aria-label="Měsíce">
            {MONTHS.map((l, i) => (
              <Link key={l} href={`${base}?month=${i + 1}&year=${year}`} aria-current={i + 1 === month ? 'page' : undefined}>{l}</Link>
            ))}
          </nav>
        )}
        {list.length === 0 ? (
          <p className="kf-empty" style={{ color: '#9c99b0' }}>V tomto období zatím nemáme žádné premiéry.</p>
        ) : mode === 'month' ? (
          <div className="kf-grid">{list.map(card)}</div>
        ) : (
          Array.from(byMonth.keys()).sort((a, b) => a - b).map((k) => (
            <section key={k} className="kf-prem-month">
              <div className="kf-sh"><h2 style={{ textTransform: 'capitalize' }}>{MONTHS_LONG[k]}</h2><Link href={`${base}?month=${k + 1}&year=${year}`}>Celý měsíc ›</Link></div>
              <div className="kf-grid">{byMonth.get(k)!.map(card)}</div>
            </section>
          ))
        )}
        {annual && <section id="bez-data" className="cinema-soon">
          <h2>Ohlášené filmy bez přesného termínu</h2>
          <ul>{waiting.map(e=>{
            const movie=announced.find(m=>m.id==='ufd27-'+e.key) || announced.find(m=>[e.title,e.original].some(n=>[m.title,m.originalTitle].some(t=>t?.toLowerCase()===n.toLowerCase())));
            return <li key={e.key}>{movie ? <Link href={'/movie/'+movie.slug}>{e.title}</Link> : e.title}</li>;
          })}</ul>
          <details><summary>Rezervované termíny bez konečného názvu</summary>
            <ul>{plan.filter(e=>e.slot).map(e=><li key={e.key}>{new Date(e.date).toLocaleDateString('cs-CZ')} · {e.distributor} · {e.original}</li>)}</ul>
          </details>
          <p>Výchozí plán · <a href="https://ufd.cz/plan-premier-ufd-c-482026">Unie filmových distributorů, 48/2026</a>. Termíny se mohou změnit.</p>
        </section>}
      </div>
    </div>
  );
}
