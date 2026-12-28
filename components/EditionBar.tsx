'use client';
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
 return <aside lang="en" style={{background:'#10161f',color:'white',display:'flex',justifyContent:'center',alignItems:'center',gap:15,padding:offer?'13px 15px':'4px 12px',fontSize:offer?14:12,flexWrap:'wrap'}}>
 {offer&&<strong>Would you like to read KrálFilmu in English?</strong>}
 <a href={dest} onClick={()=>remember('en')} style={{color:'#a2ed72',fontWeight:800}}>{offer?'Open English edition →':article?'Read in English →':'English edition →'}</a>
 {offer&&<button type="button" onClick={()=>remember('cs')}>Stay in Czech</button>}
 </aside>;
}
export function Czech({href='/'}:{href?:string}){
 return <a href={href} lang="cs" onClick={()=>{document.cookie='kf_edition=cs; path=/; max-age=31536000; SameSite=Lax'}}>Česky</a>
}
