'use client';
import {useState} from 'react';
import s from './Studio.module.css';
type Match={id:number;title:string;year:string;mediaType:string};
export default function TmdbPicker({pick,initial='',auto=false}:{pick:(url:string,title:string)=>void;initial?:string;auto?:boolean}){
 const [query,change]=useState(initial);
 const [matches,setMatches]=useState<Match[]>([]);
 const [urls,setUrls]=useState<string[]>([]);
 const [title,setTitle]=useState('');
 const [status,notify]=useState('');
 const [loading,setLoading]=useState(false);
 async function lookup(match?:Match){
   if(loading)return;
   setLoading(true);notify('Hledám…');setUrls([]);
   if(!match)setMatches([]);
   try{
     const r=await fetch('/api/admin/news/tmdb?'+(match?'type='+match.mediaType+'&id='+match.id:'q='+encodeURIComponent(query.trim())),{signal:AbortSignal.timeout(12000)});
     const data=await r.json();
     if(!r.ok)throw Error(data.error);
     if(match){setUrls(data.urls);setTitle(data.title)}
     else setMatches(data.results);
     notify((data.urls||data.results).length?'':'Nic nenalezeno. Můžete nahrát vlastní fotografii.');
   }catch(e){notify(e instanceof Error?e.message:'Chyba TMDB')}
   finally{setLoading(false)}
 }
 return <details onToggle={e=>{if(auto&&e.currentTarget.open&&query.length>=2&&!matches.length&&!status)void lookup()}}>
 <summary style={{cursor:'pointer',fontWeight:700}}>Vybrat z TMDB · bez kopie na Cloudinary</summary>
 <div className={s.row}>
 <input aria-label="Název filmu či seriálu" placeholder="Název filmu či seriálu" style={{minWidth:0,flex:'1 1 150px',padding:9}} value={query} onChange={e=>change(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void lookup()}}}/>
 <button type="button" disabled={loading||query.trim().length<2} onClick={()=>lookup()}>Najít</button>
 </div>
 <div className={s.row}>{matches.map(m=><button type="button" key={m.mediaType+m.id} disabled={loading} onClick={()=>lookup(m)}>{m.title} · {m.year} · {m.mediaType==='tv'?'seriál':'film'}</button>)}</div>
 <small role="status">{status}</small>
 <div className={s.shelf}>{urls.map((url,i)=><button type="button" key={url} onClick={()=>pick(url,title)}><img alt={title+' '+(i+1)} src={url.replace(/\/w(1280|780)\//,'/w300/')}/></button>)}</div>
 </details>;
}
