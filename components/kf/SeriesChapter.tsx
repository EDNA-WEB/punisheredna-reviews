import SeriesScores from './SeriesScores';
import Link from 'next/link';
import f from './FilmProfile.module.css';
import s from './SeriesChapter.module.css';
import type {ReactNode} from 'react';
import {englishSeason} from '@/lib/englishSeason';

type Entry={number:number;title:string|null;onlineImage:string|null;releaseDate:Date|null;score:number|null;seen?:boolean};
type Props={
 en:boolean;series:string;root:string;seasonPath:string;season:number;episodePath:string;episode?:number;
 tmdb:number|null;picture:string|null;poster:string|null;title:string;year:string|null;
 summary:string|null;released:boolean;date:Date|null;rating:number|null;votes:number;
 prev:string|null;next:string|null;entries:Entry[];seasons:number[];
 watched:ReactNode;actions:ReactNode;rate:ReactNode;trailer:ReactNode;credits:ReactNode;
 side:ReactNode;children:ReactNode
};
export default async function SeriesChapter(p:Props){
 const {en,episode,season,seasonPath,entries}=p;
 const ep=episode!=null;
 const t=(cz:string,eng:string)=>en?eng:cz;
 const seasonName=t('Série','Season');
 const format=(d:Date|null)=>d?.toLocaleDateString(en?'en-GB':'cs-CZ',{day:'numeric',month:'short',year:'numeric'});
 const meta=await englishSeason(p.tmdb,season) as {episodes?:{episode_number:number;vote_average?:number;still_path?:string;name?:string}[]}|null;
 const still=(n:number,width='w500')=>{
  const path=meta?.episodes?.find(x=>x.episode_number===n)?.still_path;
  return path?'https://image.tmdb.org/t/p/'+width+path:null;
 };
 const image=(ep?still(episode,'w1280'):null)||p.picture||still(entries[0]?.number,'w1280')||p.poster;
 const episodeList=<div className={s.list}>{entries.map(e=>{
  const shot=still(e.number)||e.onlineImage;
  const name=en?meta?.episodes?.find(x=>x.episode_number===e.number)?.name||e.title:e.title;
  return <Link key={e.number} prefetch={false} aria-current={episode===e.number?'page':undefined} href={seasonPath+season+p.episodePath+e.number}>
   <div>{shot?<img src={shot} alt="" loading="lazy"/>:<strong>{String(e.number).padStart(2,'0')}</strong>}</div>
   <span><small>{'S'+String(season).padStart(2,'0')+'E'+String(e.number).padStart(2,'0')}{e.seen?'　✓':''}</small>
   <b>{name||t('Epizoda ','Episode ')+e.number}</b>{e.releaseDate&&<time>{format(e.releaseDate)}</time>}</span>
   {e.score!==null&&p.released&&<em>{e.score} %</em>}
  </Link>
 })}</div>;
 return <div className={'kf '+f.profile+' '+s.page}>
 <header className={f.hero}>
 {image&&<img src={image} alt="" fetchPriority="high"/>}
 <div className={'kf-w '+f.intro}>
 <div><div className={f.kicker}><Link href={p.root}>{p.series}</Link>　/　<Link href={seasonPath+season}>{seasonName} {season}</Link>{ep?'　/　'+t('Epizoda ','Episode ')+episode:''}</div>
 <h1>{p.title}</h1>
 <p>{[format(p.date)||p.year,!ep&&entries.length?t('Počet epizod · ','Episodes · ')+entries.length:null,!p.released?t('Před premiérou','Upcoming'):null].filter(Boolean).join('　·　')}</p>
 <div className={s.arrows}>
 {p.prev&&<Link href={p.prev}>← {t('Předchozí','Previous')}</Link>}
 <Link href={ep?seasonPath+season:p.root}>{ep?t('Všechny díly','All episodes'):t('Profil seriálu','Series')}</Link>
 {p.next&&<Link href={p.next}>{t('Další','Next')} →</Link>}{p.watched}
 </div></div>
 <a href="#rating" className={f.rating}><b style={{background:'radial-gradient(closest-side,#171521 86%,transparent 88%),conic-gradient(#ae91ff '+(p.rating||0)+'%,#ffffff40 0)'}}>{p.rating===null?'–':p.rating+' %'}</b><span>{t('Hodnocení čtenářů','Reader rating')}<small>{t('Hlasů','Votes')} · {p.votes}</small></span><em>{t('Hodnotit','Rate')}</em></a>
 </div></header>
 <div className="kf-w">
 <nav className={s.seasons} aria-label={seasonName}>{p.seasons.map(n=><Link aria-current={season===n?'page':undefined} key={n} prefetch={false} href={seasonPath+n}>{seasonName} {n}</Link>)}</nav>
 <div className={s.layout}>
 <div className={s.main}>
 {p.summary&&<p className={f.summary}>{p.summary}</p>}
 <div className={s.actions}>{p.actions}</div>
 <div id="rating" className={s.rate}>{p.rate}</div>
 {!!entries.length&&<SeriesScores base={seasonPath} ep={p.episodePath} number={season} en={en} entries={entries.map(e=>{const v=meta?.episodes?.find(x=>x.episode_number===e.number)?.vote_average;return {number:e.number,score:e.score,tmdb:v?Math.round(v*10):undefined}})}/>}
 {!!entries.length&&(ep?<details className={s.panel}><summary>{t('Epizody série','Season episodes')} · {entries.length}</summary>{episodeList}</details>:<section className={f.section}><h2>{t('Epizody','Episodes')}</h2>{episodeList}</section>)}
 {p.trailer&&<details className={s.panel}><summary>{t('Videoukázka','Video preview')}</summary><div className={s.video}>{p.trailer}</div></details>}
 {p.children}</div>
 <aside className={s.side}><h2>{t('Tvůrci a obsazení','Cast and crew')}</h2>{p.credits}{p.side}</aside>
 </div></div></div>
}
