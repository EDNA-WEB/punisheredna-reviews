'use client';
import {useState} from 'react';
import {history} from './history';
import s from './preview.module.css';
export type Artwork={title:string;name:string;image:string|null;slug:string|null;back:string|null};
const money=(n:number)=> (n/1e6).toLocaleString('cs-CZ',{maximumFractionDigits:2})+' mil. $';
const percent=(v:number)=> (v>0?'+':'')+v.toLocaleString('cs-CZ',{maximumFractionDigits:1})+' %';
const sum=(i:number)=>history[i]?.items.reduce((a,m)=>a+m.g,0);
const date=(i:number)=>new Date(history[i].end).toLocaleDateString('cs-CZ',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const palette=['#6941dd','#22b8a5','#f5a441','#d2cde1'];
export default function Pulse({art,detail}:{art:Artwork[];detail:()=>void}){
 const [index,select]=useState(0),[expanded,expand]=useState(-1);
 const items=history[index].items.map((m,i)=>{
  const photo=art.find(a=>a.title===m.title);
  const old=history[index+1]?.items.findIndex(o=>o.title===m.title)??-1;
  const before=history[index+1]?.items[old]?.g;
  return {...m,i,photo,name:photo?.name||m.title,move:old<0?null:old-i,change:before?100*(m.g/before-1):null};
 });
 const [lead,second]=items,all=sum(index),previous=sum(index+1);
 const newcomers=items.filter(m=>m.w===1);
 const share=lead.g/all*100;
 const parts=[lead.g,second.g,items[2].g,all-lead.g-second.g-items[2].g];
 const max=Math.max(...history.map((_,j)=>sum(j)));
 const choose=(i:number)=>{select(i);expand(-1)};
 return <>
 <div className={s.filter}><strong>USA a Kanada</strong><select aria-label="Víkend do" value={index} onChange={e=>choose(Number(e.target.value))}>{history.map((h,i)=><option key={i} value={i}>Do {date(i)}</option>)}</select></div>
 <div className={s.cover} style={{backgroundImage:'linear-gradient(90deg,#0e0a22 0%,rgba(14,10,34,.78) 34%,rgba(14,10,34,.1) 92%),linear-gradient(0deg,#0f0b20b5,transparent 55%),url("'+(lead.photo?.back||lead.photo?.image||'')+'")'}}>
 <div><small>ČÍSLO 1　 /　 {lead.w}. TÝDEN V KINECH</small>
 <h2>{lead.name}</h2><strong>{money(lead.g)}</strong>
 <p>{lead.move===0?'Obhajuje první místo. ':''}Na druhý film má náskok {money(lead.g-second.g)}. Z každých 100 dolarů v první desítce získal {Math.round(share)}.</p>
 {lead.photo?.slug&&<a href={'/movie/'+lead.photo.slug}>Profil filmu　↗</a>}</div>
 <div className={s.podium}>{items.slice(1,3).map(m=><button key={m.title} onClick={()=>{expand(m.i);document.getElementById('week-table')?.scrollIntoView({behavior:'smooth'})}}>{m.photo?.image&&<img src={m.photo.image} alt=""/>}<span>0{m.i+1}</span><b>{m.name}</b>{money(m.g)}</button>)}</div></div>
 <div className={s.strip}><div>Tržby TOP 10<b>{money(all)}</b></div><div>Proti minule<b style={{color:previous&&all<previous?'#bf354c':'#097461'}}>{previous?percent(100*(all/previous-1)):'—'}</b></div><div>Novinky v TOP 10<b>{newcomers.length} z 10</b></div><div>Tržby novinek<b>{money(newcomers.reduce((a,m)=>a+m.g,0))}</b></div></div>
 <div className={s.grid}><section id="week-table" style={{scrollMarginTop:100}}><h2>Víkend pod lupou</h2><p>Klepnutím na film zobrazíte jeho vývoj v TOP 10.</p>
 <div className={s.headrow}><span>#</span><span>Film</span><span>Víkend</span><span>Změna</span><span>Celkem</span></div>
 {items.map(m=>{
 const timeline=history.slice(index).map(h=>h.items.find(a=>a.title===m.title)?.g).reverse();
 const peak=Math.max(...timeline.map(v=>v||0));
 return <div key={m.title} className={s.entry}><button className={s.line} aria-expanded={expanded===m.i} onClick={()=>expand(expanded===m.i?-1:m.i)}>
 <strong>{m.i+1}<small>{m.move==null?'':m.move===0?'–':m.move>0?'↑'+m.move:'↓'+Math.abs(m.move)}</small></strong>
 <span>{m.photo?.image&&<img loading="lazy" src={m.photo.image} alt=""/>}<span><b>{m.name}</b><small>{m.w===1?'Premiéra':m.w+'. týden'}</small></span></span>
 <b>{money(m.g)}<i style={{width:100*m.g/lead.g+'%'}}/></b><b style={{color:m.change==null?'#6335ce':m.change<0?'#b82e48':'#087557'}}>{m.change!=null?percent(m.change):m.w===1?'NOVÉ':'—'}</b><span>{money(m.total)}</span></button>
 {expanded===m.i&&<div className={s.more}><b>Celkem v USA a Kanadě　{money(m.total)}</b><p>Podíl na TOP 10　{percent(m.g/all*100).replace('+','')}</p>
 {timeline.map((n,j)=>n!=null&&<div key={j}><span>{date(history.length-1-j)}</span><i style={{width:35*n/peak+'%'}}/>{money(n)}</div>)}
 {m.photo?.slug&&<a href={'/movie/'+m.photo.slug}>Otevřít profil　↗</a>}</div>}</div>})}
 </section><div className={s.rail}>
 <aside><small>8 VÍKENDŮ　 /　 TOP 10</small><h2>Jak se daří kinům?</h2>
 <p>{date(index)} · {money(all)}</p>
 <div className={s.bars}>{history.map((h,j)=><button key={j} aria-label={date(j)} aria-pressed={j===index} onClick={()=>choose(j)}><i style={{height:Math.max(3,110*sum(j)/max)}}/>{h.end.slice(8)}.{Number(h.end.slice(5,7))}.</button>).reverse()}</div>
 <p>Vyberte sloupec pro změnu víkendu.</p></aside>
 <aside><small>PODÍLY NA TRŽBÁCH</small><div className={s.split}>{parts.map((n,i)=><i key={i} style={{width:100*n/all+'%',background:palette[i]}}/>)}</div>
 {parts.map((n,i)=><div className={s.key} key={i}><i style={{background:palette[i]}}/>{i===3?'Zbylých sedm':items[i].name}<b>{percent(100*n/all).slice(1)}</b></div>)}</aside>
 <button className={s.feature} onClick={detail}>Duna vs. Duna 2<b>Který díl udržel diváky déle?</b>Porovnat osm víkendů　→</button></div></div>
 <footer>Archiv KrálFilmu · Box Office Mojo / IMDb · USD. Změny porovnávají dva sousední víkendy. Pomlčka označuje chybějící srovnání.</footer>
 </>
}
