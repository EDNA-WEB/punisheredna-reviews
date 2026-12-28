'use client';
import s from './EditionBar.module.css';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
export default function EditionBar({foreign}:{foreign:boolean}){
 const path=usePathname();
 const [offer,show]=useState(false);
 const [article,set]=useState('');
 const en=path==='/en'||path.startsWith('/en/');
 const remember=(v:string)=>{document.cookie='kf_edition='+v+'; path=/; max-age=31536000; SameSite=Lax';show(false)};
 useEffect(()=>{
   if(en)remember('en');
   else show(foreign&&!document.cookie.match(/(?:^|; )kf_edition=/));
 },[foreign,en]);
 useEffect(()=>{
   set('');
   if(!path.startsWith('/news/'))return;
   const ctrl=new AbortController();
   fetch('/api/edition?slug='+encodeURIComponent(path.slice(6)),{signal:ctrl.signal}).then(r=>r.json()).then(d=>{if(!ctrl.signal.aborted)set(d.slug||'')}).catch(()=>{});
   return ()=>ctrl.abort();
 },[path]);
 if(en)return <aside className={s.languages}><a lang="cs" href={path.startsWith('/en/movie/')?path.slice(3):'/'} onClick={()=>remember('cs')} aria-label="Česká verze">CS</a></aside>;
 if(path.startsWith('/admin'))return null;
 const dest=path.startsWith('/movie/')?'/en'+path:article?'/en/news/'+article:({'/filmy':'/en/movies','/serialy':'/en/tv','/kino':'/en/cinema','/trailery':'/en/trailers','/box-office':'/en/box-office','/novinky':'/en/news'} as Record<string,string>)[path]||'/en';
 return <aside className={s.languages} aria-label="Jazyk">
 <a lang="en" href={dest} onClick={()=>remember('en')} title="English edition" aria-label="Switch to English">{offer?'English?':'EN'}</a>
 {offer&&<button type="button" aria-label="Stay in Czech" onClick={()=>remember('cs')}>×</button>}
 </aside>;
}
export function Czech({href='/'}:{href?:string}){
 return <a href={href} lang="cs" onClick={()=>{document.cookie='kf_edition=cs; path=/; max-age=31536000; SameSite=Lax'}}>Česky</a>
}
