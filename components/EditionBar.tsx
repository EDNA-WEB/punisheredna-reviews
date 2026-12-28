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
 if(en||path.startsWith('/admin'))return null;
 const dest=path.startsWith('/movie/')?'/en'+path:article?'/en/news/'+article:({'/filmy':'/en/movies','/serialy':'/en/tv','/kino':'/en/cinema','/trailery':'/en/trailers','/box-office':'/en/box-office','/novinky':'/en/news'} as Record<string,string>)[path]||'/en';
 return <aside className={s.languages} aria-label="Jazyk">
 {offer&&<span lang="en">Read KrálFilmu in English?</span>}
 <div><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/></svg>
 {offer?<button type="button" onClick={()=>remember('cs')}>Stay in Czech</button>:<span aria-current="true">Čeština</span>}<i aria-hidden="true"/>
 <a lang="en" href={dest} onClick={()=>remember('en')}>English</a></div>
 </aside>;
}
export function Czech({href='/'}:{href?:string}){
 return <a href={href} lang="cs" onClick={()=>{document.cookie='kf_edition=cs; path=/; max-age=31536000; SameSite=Lax'}}>Česky</a>
}
