'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import s from './SourceDialog.module.css';
type Source={channel:string;host:string;placement:string;views:number};
type Visit=Source&{opened:string;seconds:number;depth:number;via:string;entry:string;country:string;device:string;audience:string;language:string;campaign:string};
type Result={sources:Source[];latest:Visit[];count:number};
const region=new Intl.DisplayNames(['cs'],{type:'region'});
const source=(x:Source)=>[x.channel==='Odkaz z webu'&&x.host?x.host:x.channel,x.placement].filter(Boolean).join(' · ');
export default function SourceDialog({article,close,update}:{article:string;close:()=>void;update:(n:number)=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [data,set]=useState<Result>(),[error,fail]=useState(false),[retry,reload]=useState(0);
 useEffect(()=>{const dialog=ref.current!;dialog.showModal();return ()=>{dialog.close()}},[]);
 useEffect(()=>{
  const ctrl=new AbortController();
  async function load(){
   try{
    const r=await fetch('/api/admin/audience/article?article='+encodeURIComponent(article),{signal:ctrl.signal,cache:'no-store'});
    if(!r.ok)throw Error();
    const result=await r.json();
    if(!ctrl.signal.aborted){set(result);update(result.count);fail(false)}
   }catch{if(!ctrl.signal.aborted)fail(true)}
  }
  void load();
  const timer=setInterval(()=>{if(!document.hidden)void load()},30000);
  return ()=>{clearInterval(timer);ctrl.abort()};
 },[article,retry,update]);
 return createPortal(<dialog className={s.panel} aria-labelledby="origin-title" ref={ref} onClose={e=>{if(!e.currentTarget.open)close()}} onClick={e=>{if(e.target===ref.current)close()}}>
 <div><button aria-label="Zavřít" onClick={close}>×</button><small>SOUKROMÝ PŘEHLED　/　90 DNÍ</small><h2 id="origin-title">Odkud přišli čtenáři?</h2>
 {error?<p>Data se nepodařilo načíst. <button onClick={()=>reload(v=>v+1)}>Zkusit znovu</button></p>:!data?<p>Načítám zdroje…</p>:<>
 <p>Oko u článku · <b>{data.count} čtení</b> od spuštění počítadla, nejvýše jednou za čtenáře denně.</p>
 {!data.latest.length?<section><strong>{data.count?'Zdroj není k dispozici':'Zatím žádné čtení'}</strong><p>{data.count?'U tohoto článku nemáme za posledních 90 dní podrobná data. Čtení mohlo být zaznamenáno před souhlasem s analytikou nebo před zavedením měření. Původ zpětně nezjistíme.':'Po prvním měřeném otevření se zde zobrazí jeho zdroj.'}</p></section>:<>
 <h3>Zdroje podle počtu otevření</h3>
 {data.sources.map((x,i)=><div className={s.row} key={i}><strong>{source(x)}</strong><b>{x.views}×</b></div>)}
 <h3>Poslední měřená otevření</h3>
 {data.latest.map((x,i)=><section key={i}><small>{new Date(x.opened).toLocaleString('cs-CZ',{timeZone:'Europe/Prague',dateStyle:'medium',timeStyle:'short'})} · Praha</small>
 <strong>{source(x)}</strong>
 {x.channel==='Přímá / neznámá'&&<p>Chybí označení odkazu i odkazující web. Může jít o vložený odkaz nebo skrytý zdroj.</p>}
 {x.host&&<p>Odkazující web · {x.host}</p>}
 {x.campaign&&<p>Kampaň · {x.campaign}</p>}
 <p>{[x.entry&&'Vstup: '+x.entry,x.via&&x.via!=='Vstup'&&'Před článkem: '+x.via].filter(Boolean).join(' · ')}</p>
 <p>{[x.audience,x.device,/^[A-Z]{2}$/.test(x.country)?region.of(x.country):'',x.language].filter(Boolean).join(' · ')}</p>
 <p>Aktivní čas {Math.floor(x.seconds/60)}:{String(x.seconds%60).padStart(2,'0')} · Dosah textu {x.depth} %</p></section>)}
 <p>Podrobnosti zahrnují pouze otevření se souhlasem, včetně opakovaných. Jejich počet se může lišit od oka.</p></>}
 </>}
 <a href={'/admin/analytics?article='+encodeURIComponent(article)}>Podrobná analytika článku →</a></div></dialog>,document.body)
}
