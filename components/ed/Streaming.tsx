'use client';
import {useEffect,useRef,useState} from 'react';
import {services,modes,type Card,type Offer} from '@/lib/streamOffers';
import s from './Streaming.module.css';

type Result={region:string;items:Offer[];cards:Card[]};
export default function Streaming({en,slug}:{en:boolean;slug?:string}){
 const t=(cz:string,eng:string)=>en?eng:cz;
 const base=en?'/en':'';
 const rail=useRef<HTMLDivElement>(null);
 const [region,setRegion]=useState<string|null>(null),[service,setService]=useState(-1);
 const [data,setData]=useState<Result>(),[error,setError]=useState(false),[retry,reload]=useState(0);
 useEffect(()=>{
  let country=new URLSearchParams(location.search).get('watch');
  try{country=country||localStorage.getItem('kf-watch-region')}catch{}
  setRegion(country||'');
 },[slug]);
 useEffect(()=>{
  if(region===null)return;
  const controller=new AbortController();
  setData(undefined);setError(false);
  const params=new URLSearchParams({region,service:String(service),lang:en?'en':'cs'});
  if(slug)params.set('slug',slug);
  fetch('/api/streaming?'+params,{signal:controller.signal}).then(async r=>{
   if(!r.ok)throw Error();
   const result=await r.json();
   if(!controller.signal.aborted)setData(result);
  }).catch(()=>{if(!controller.signal.aborted)setError(true)});
  return ()=>controller.abort();
 },[region,service,slug,en,retry]);
 const country=data?.region||region||'CZ';
 const labels=en?['Subscription','Free','With ads','Rent','Buy']:['V předplatném','Zdarma','S reklamou','Půjčení','Koupě'];
 const names=new Intl.DisplayNames([en?'en':'cs'],{type:'region'});
 return <section id="stream" className={s.wrap}>
 <div className={s.head}><h2>{slug?t('Kde sledovat','Where to watch'):t('Na streamu','Now streaming')}</h2>
 <select aria-label={t('Země','Country')} value={country} onChange={e=>{setRegion(e.target.value);try{localStorage.setItem('kf-watch-region',e.target.value)}catch{}}}>
 {Array.from(new Set(['CZ','SK','US','GB','DE','AT','PL','HU','FR','IT','ES','CA',country])).filter(c=>/^[A-Z]{2}$/.test(c)).map(c=><option key={c} value={c}>{names.of(c)}</option>)}</select>
 {!slug&&[-1,1].map(n=><button className={s.arrow} key={n} aria-label={n<0?t('Zpět','Previous'):t('Další','Next')} onClick={()=>rail.current?.scrollBy({left:n*rail.current.clientWidth*.85,behavior:'smooth'})}>{n<0?'‹':'›'}</button>)}</div>
 {!slug&&<div className={s.filters}>{[t('Vše','All'),...services].map((x,i)=><button key={x} aria-pressed={i-1===service} onClick={()=>setService(i-1)}>{x}</button>)}</div>}
 {error&&<button onClick={()=>reload(retry+1)}>{t('Akce se nezdařila · Zkusit znovu','Action failed · Retry')}</button>}
 {!data&&!error&&<small role="status">{t('Ověřujeme nabídku…','Checking availability…')}</small>}
 {data&&(slug?<>

 {!data.items.length&&<p>{t('Pro tuto zemi zatím nemáme potvrzenou nabídku.','No confirmed offers for this country yet.')}</p>}
 {modes.map((mode,i)=>{
  const items=data.items.filter(x=>x.mode===mode);
  return !!items.length&&<div className={s.row} key={mode}><strong>{labels[i]}</strong>
  {items.map(x=>{
    const content=<>{x.logo&&<img src={x.logo} width="26" height="26" alt=""/>}{x.name}</>;
    return x.url?<a key={x.id} href={x.url} target="_blank" rel="noopener noreferrer">{content} ↗</a>:<span key={x.id}>{content}</span>
  })}</div>
 })}
 </>:data.cards.length?<div ref={rail} className={s.rail}>{data.cards.map(c=><a key={c.slug} href={base+'/movie/'+c.slug+'?watch='+country+'#stream'}>
 <img loading="lazy" src={c.poster.replace('/original/','/w342/')} alt=""/>{c.fresh&&<em>{t('Nově','New')}</em>}<b>{c.title}</b><small>{c.provider}</small></a>)}</div>:<p>{t('Pro tento výběr nemáme potvrzené tituly.','No confirmed titles for this selection.')}</p>)}
 {data&&!slug&&<small className={s.credit}>JustWatch · TMDB</small>}
 </section>
}
