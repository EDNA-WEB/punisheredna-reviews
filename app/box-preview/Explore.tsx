'use client';
import {moneyFormat} from './Market';
import {useState} from 'react';
import {useMarket,type Weeks} from './Market';
import type {Artwork} from './Pulse';
import s from './preview.module.css';
const normalize=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function appearances(history:Weeks,title:string,en:boolean){
 return history.flatMap((h,k)=>h.items.flatMap((m,j)=>m.title===title?[{...m,rank:j+1,k,date:new Date(h.end).toLocaleDateString(en?'en-GB':'cs-CZ',{timeZone:'UTC'})}]:[]));
}
export function Search({art,open,films}:{art:Artwork[];open:(t:string)=>void;films:{name:string;slug:string|null;sub:string;value:number|null}[]}){
 const {en,history}=useMarket();
 const short=moneyFormat(en);

 const [q,set]=useState('');
 const key=normalize(q);
 const found=art.filter(a=>[a.name,a.title].some(t=>normalize(t).includes(key)));
 const world=films.filter((m,j)=>normalize(m.name).includes(key)&&films.findIndex(x=>x.slug===m.slug)===j);
 return <div className={s.find}><label><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" aria-label={(en?"Find a film in the charts":"Najít film v žebříčcích")} placeholder={(en?"Search all charts":"Hledat film ve všech žebříčcích")} value={q} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')set('');if(e.key==='Enter'&&key&&found.length){open(found[0].title);set('')}}}/></label>
 {key&&<div>{!found.length&&!world.length&&<p>{(en?"Film not found in these charts.":"Film se v dostupných žebříčcích nevyskytuje.")}</p>}
 {found.map(a=><button key={a.title} onClick={()=>{open(a.title);set('')}}><b>{a.name}</b>USA · {appearances(history,a.title,en).length}{(en?"× in top 10 →":"× v TOP 10　→")}</button>)}
 {world.map(a=><a key={a.slug} href={(en?'/en':'')+'/movie/'+a.slug+'#box-office'}><b>{a.name} · {a.sub}</b>{(en?"Worldwide · ":"Svět · ")}{short(a.value!)}　↗</a>)}</div>}</div>
}
export function Compare({art,pair,change,jump}:{art:Artwork[];pair:string[];change:(v:string[])=>void;jump:(k:number,t:string)=>void}){
 const {en,history}=useMarket();
 const short=moneyFormat(en);
 const exact=(v:number)=>en?'$'+v.toLocaleString('en-US'):v.toLocaleString('cs-CZ')+' $';
 const [gross,metric]=useState(false),[release,align]=useState(true);
 const series=pair.map(t=>appearances(history,t,en));
 const key=gross?'total':'g';
 const keys=Array.from(new Set(series.flat().map(m=>release?m.w:m.k))).sort((a,b)=>release?a-b:b-a);
 const peak=Math.max(...series.flat().map(m=>m[key]));
 return <div className={s.compare}><h2>{(en?"Compare films":"Porovnat filmy")}</h2><p>{(en?"US and Canada · select two films from the weekend archive.":"USA a Kanada · vyberte dvě položky z víkendového archivu.")}</p>
 <div className={s.pair}>{pair.map((title,j)=>{
 const film=art.find(a=>a.title===title)!;
 const best=Math.min(...series[j].map(m=>m.rank));
 return <div key={j}>{film.image&&<img src={film.image} alt=""/>}<section>
 <select aria-label={'Film '+(j+1)} value={title} onChange={e=>change(pair.map((v,i)=>i===j?e.target.value:v))}>{art.map(a=><option disabled={a.title===pair[1-j]} key={a.title} value={a.title}>{a.name}</option>)}</select>
 <small>{(en?"Peak #":"Nejlepší pozice #")}{best} · {series[j].length}{(en?"× in top 10":"× v TOP 10")}</small>
 <b>{short(series[j][0].total)}</b><p>{(en?"Total as of ":"Celkem k ")}{series[j][0].date}</p></section></div>})}</div>
 <div className={s.options}><div className={s.switcher}><button aria-pressed={!gross} onClick={()=>metric(false)}>{(en?"Weekend":"Za víkend")}</button><button aria-pressed={gross} onClick={()=>metric(true)}>{(en?"Total":"Celkem")}</button></div><div className={s.switcher}><button aria-pressed={release} onClick={()=>align(true)}>{(en?"Since release":"Od premiéry")}</button><button aria-pressed={!release} onClick={()=>align(false)}>{(en?"By date":"Podle data")}</button></div></div>
 {keys.map(n=>{
 const matches=series.map(list=>list.find(m=>(release?m.w:m.k)===n));
 const [a,b]=matches;
 return <section className={s.match} key={n}><strong>{release?n+(en?" · week":". týden"):new Date(history[n].end).toLocaleDateString(en?'en-GB':'cs-CZ',{timeZone:'UTC'})}</strong>
 {matches.map((m,j)=>m?<button key={j} onClick={()=>jump(m.k,m.title)} aria-label={m.title+' '+m.date+' '+exact(m[key])}><i><span style={{width:100*m[key]/peak+'%'}}/></i><b>{exact(m[key])}</b></button>:<button key={j} disabled>—</button>)}
 {a&&b&&<p>{(en?"Difference　":"Rozdíl　")}<b>{exact(Math.abs(a[key]-b[key]))}</b></p>}</section>
 })}
 <p>{(en?"Figures in USD. A dash means the film is absent from that weekend’s top ten. Select an amount to view the chart.":"Částky v USD. Pomlčka znamená, že film v tomto týdnu nemáme v TOP 10. Klepněte na částku pro celý víkend.")}</p></div>
}
