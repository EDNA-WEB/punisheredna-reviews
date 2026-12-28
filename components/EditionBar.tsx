'use client';
import s from './EditionBar.module.css';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
export default function EditionBar({foreign}:{foreign:boolean}){
 const path=usePathname();
 const routes:Record<string,string>={'/watchlist':'/en/watchlist','/poznamky':'/en/notes','/login':'/en/login','/register':'/en/register','/vod':'/en/streaming','/rebricky':'/en/rankings','/filmy':'/en/movies','/serialy':'/en/tv','/kino':'/en/cinema','/trailery':'/en/trailers','/box-office':'/en/box-office','/novinky':'/en/news','/box-office/porovnanie':'/en/compare'};
 const [offer,show]=useState(false);
 const [article,set]=useState('');
 const en=path==='/en'||path.startsWith('/en/');
 function filters(e:React.MouseEvent<HTMLAnchorElement>){
  const u=new URL(e.currentTarget.href);
  for(const [key,value] of new URLSearchParams(location.search)){
    if(['year','month','page','typ','zanr','rok','obdobi','stav','type','sort','lang','tab','q','n'].includes(key))u.searchParams.set(key,value);
  }
  if(u.pathname==='/kino'&&u.searchParams.has('year')&&!u.searchParams.has('month'))u.pathname='/kino/rocny-prehlad';
  e.currentTarget.href=u.href;
 }
 const remember=(v:string)=>{document.cookie='kf_edition='+v+'; path=/; max-age=31536000; SameSite=Lax';show(false)};
 useEffect(()=>{
   if(en)remember('en');
   else show(foreign&&!document.cookie.match(/(?:^|; )kf_edition=/));
 },[foreign,en]);
 useEffect(()=>{
   set('');
   if(!path.startsWith('/news/')&&!path.startsWith('/en/news/'))return;
   const ctrl=new AbortController();
   fetch('/api/edition?'+(en?'english=1&':'')+'slug='+encodeURIComponent(path.split('/').pop()||''),{signal:ctrl.signal}).then(r=>r.json()).then(d=>{if(!ctrl.signal.aborted)set(d.slug||'')}).catch(()=>{});
   return ()=>ctrl.abort();
 },[path,en]);
 if(en)return <aside className={s.languages}><a lang="cs" href={path.startsWith('/en/movie/')?path.slice(3).replace('/season/','/sezona/').replace('/episode/','/epizoda/'):path.startsWith('/en/person/')?path.replace('/en/person/','/osobnost/'):article?'/news/'+article:Object.keys(routes).find(key=>routes[key]===path)||'/'} onClick={e=>{filters(e);remember('cs')}} aria-label="Česká verze">CS</a></aside>;
 if(path.startsWith('/admin'))return null;
 const dest=path.startsWith('/movie/')?'/en'+path.replace('/sezona/','/season/').replace('/epizoda/','/episode/'):path.startsWith('/osobnost/')?path.replace('/osobnost/','/en/person/'):article?'/en/news/'+article:routes[path.replace('/rocny-prehlad','')]||'/en';
 return <aside className={s.languages} aria-label="Jazyk">
 <a lang="en" href={dest} onClick={e=>{filters(e);remember('en')}} title="English edition" aria-label="Switch to English">{offer?'English?':'EN'}</a>
 {offer&&<button type="button" aria-label="Stay in Czech" onClick={()=>remember('cs')}>×</button>}
 </aside>;
}
export function Czech({href='/'}:{href?:string}){
 return <a href={href} lang="cs" onClick={()=>{document.cookie='kf_edition=cs; path=/; max-age=31536000; SameSite=Lax'}}>Česky</a>
}
