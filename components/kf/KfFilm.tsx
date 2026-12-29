import CastPhoto from './CastPhoto';
import Streaming from '@/components/ed/Streaming';
import Link from 'next/link';
import type React from 'react';
import {getWeekendBoxOffice} from '@/lib/weekendBoxOffice';
import type { ReturnStatus } from '@/lib/kfReturn';
import FilmGallery from './FilmGallery';
import FilmFinance,{type Finance} from './FilmFinance';
import s from './FilmProfile.module.css';

export type KfFilmData = {
  watchSlug?:string;
  full?:string[];
  finance?:Finance & {slug:string};
  title: string;
  originalTitle: string | null;
  kind: string;
  year: string | null;
  runtime: string | null;
  genres: string[];
  poster: string | null;
  backdrop: string | null;
  synopsis: string | null;
  facts: { label: string; value: string }[];
  credits: { label: string; value: string }[];
  percent: number | null;
  ratingCount: number;
  ret: ReturnStatus | null;
  retLine: string | null;
  cast: { backup?:string|null; name: string; photo: string | null; href: string | null; meta: string | null }[];
  gallery: string[];
  news: { href: string; title: string; image: string | null; date: string }[];
  seasons: { href: string; label: string; meta: string }[];
};

export default async function KfFilm({ f, actions, rate, discussion, admin,en=false }: { en?:boolean; f: KfFilmData; actions?: React.ReactNode; rate: React.ReactNode; discussion: React.ReactNode; admin?: React.ReactNode }) {

 const t=(cs:string,eng:string)=>en?eng:cs;
 const finance=f.finance;
 const show=finance&&!!(finance.world||finance.budget||finance.domestic||finance.intl);
 const weekend=show?await getWeekendBoxOffice().catch(()=>null):null;
 const entry=weekend?.entries.find(row=>row.movie?.slug===finance?.slug);
 const featured=f.gallery.findIndex(src=>src.includes('Ad0C6CKwmp9mNz2iit2r9shuZTN'));
 const backdrop=(featured>=0?f.gallery[featured].replace('/w500/','/w1280/'):null)||f.backdrop||f.poster;
 const meta=[f.runtime,f.genres.slice(0,4).join(', ')].filter(Boolean).join(' · ');
 const director=f.facts.find(c=>['Director','Režie'].includes(c.label));
 const photos=f.gallery.length>0;
 return <div className={'kf '+s.profile}>
  <header className={s.hero} id="prehled">
    {backdrop&&<img src={backdrop} alt="" fetchPriority="high"/>}
    <div className={'kf-w '+s.intro}>
     <div>
      <div className={s.kicker}>{[f.kind,f.year].filter(Boolean).join('　/　')}</div>
      <h1>{f.title}</h1>
      {f.originalTitle&&f.originalTitle!==f.title&&<p>{f.originalTitle}</p>}
      {meta&&<p>{meta}</p>}
      {director&&<p>{director.label}　{director.value}</p>}
      <div className={s.actions}>{actions}</div>
     </div>
     <a className={s.rating} href="#rating">
      <b style={{background:'radial-gradient(closest-side,#171521 86%,transparent 88%),conic-gradient(#ae91ff '+(f.percent||0)+'%,#ffffff40 0)'}}>{f.percent===null?'–':f.percent+' %'}</b>
      <span>{t('Hodnocení čtenářů','Reader rating')}<small>{f.ratingCount} {en?(f.ratingCount===1?'vote':'votes'):f.ratingCount===1?'hlas':f.ratingCount>1&&f.ratingCount<5?'hlasy':'hlasů'}</small></span>
      <em>{t('Hodnotit','Rate')}</em>
     </a>
    </div>
  </header>
  <div className="kf-w">
   <nav className={s.nav} aria-label={t('Profil','Profile')}>
    <a href="#prehled">{t('Přehled','Overview')}</a>
    {!!f.cast.length&&<a href="#cast">{t('Obsazení','Cast')}</a>}
    {photos&&<a href="#galerie">{t('Galerie','Gallery')}</a>}
    {f.watchSlug&&<a href="#stream">{t('Kde sledovat','Where to watch')}</a>}
    {show&&<a href="#box-office">Box Office</a>}
    {!!f.news.length&&<a href="#news">{t('Novinky','News')}</a>}
    {discussion&&<a href="#diskuze">{t('Diskuze','Discussion')}</a>}
   </nav>
   {f.synopsis&&<p className={s.summary}>{f.synopsis}</p>}
   {f.watchSlug&&<Streaming en={en} slug={f.watchSlug}/>}
   {show&&<FilmFinance en={en} data={{...finance,report:finance.slug==='avengers-doomsday',rank:entry?.rank,weekend:entry&&weekend?.weekendEnd?new Date(weekend.weekendEnd).toLocaleDateString(en?'en-GB':'cs-CZ'):undefined}}/>}
   {!!f.seasons.length&&<section className={s.section}><h2>{t('Série a epizody','Seasons and episodes')}</h2><div className="kf-chips">{f.seasons.map(x=><Link key={x.href} href={x.href}>{x.label} {x.meta}</Link>)}</div></section>}
   {!!f.cast.length&&<section id="cast" className={s.section}><h2>{t('Obsazení','Cast')}</h2>
    <div className={s.cast}>{f.cast.map((c,i)=>{
      const inner=<><CastPhoto key={c.photo||c.name} name={c.name} photo={c.photo} backup={c.backup}/><b>{c.name}</b>{c.meta&&<small>{c.meta}</small>}</>;
      return c.href?<Link key={i} href={c.href}>{inner}</Link>:<div key={i}>{inner}</div>
    })}</div>
   </section>}
   {photos&&<FilmGallery images={f.gallery} full={f.full} title={f.title} en={en}/>}
   {!!f.news.length&&<section id="news" className={s.section}><h2>{t('Novinky','News')}</h2><div className={s.news}>{f.news.map(n=><Link href={n.href} key={n.href}>{n.image&&<img loading="lazy" src={n.image} alt=""/>}<span>{n.title}<small>{n.date}</small></span></Link>)}</div></section>}
   <div className={s.bottom}>
    <div id="rating" className="kf-rate-box"><h3>{t('Jak se vám líbil?','How would you rate it?')}</h3>{rate}</div>
    <div className="kf-side-box"><h4>{t('Tvůrci a čísla','Credits & details')}</h4><dl>{[...f.facts,...f.credits].filter((c,i,all)=>all.findIndex(v=>v.label===c.label)===i).map(c=><div key={c.label}><dt>{c.label}</dt><dd>{c.value}</dd></div>)}</dl></div>
   </div>
   {admin}
   {discussion&&<section id="diskuze" className={s.section}><h2>{t('Diskuze','Discussion')}</h2>{discussion}</section>}
  </div>
 </div>
}
