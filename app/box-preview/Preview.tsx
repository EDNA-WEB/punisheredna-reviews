'use client';
import {Search,Compare} from './Explore';
import {Market,type Weeks,useMarket} from './Market';
import Pulse,{type Artwork} from './Pulse';
import {moneyFormat} from './Market';
import {useState} from 'react';
import s from './preview.module.css';
type Item={name:string;image:string|null;value:number|null;extra:string|number|null;sub:string;slug:string|null};
const cumulative=[82505391,157243092,204723123,233365327,252642707,265090948,272117808,276640680];
const weekends=[82505391,46215424,28505206,17606784,11352680,7432361,4333743,2947767];
function Graph(){
 const {en}=useMarket();const cash=moneyFormat(en);
 const [total,toggle]=useState(true),[point,pick]=useState(7);
 const base=total?[41011174,69284718,84116356,93169291,98301904,102152085,104609010,106223253]:[41011174,15413486,7790194,5543008,3174916,2080111,1846463,870093];
 const values=total?cumulative:weekends;
 const y=(n:number)=>148-n/(total?300000000:90000000)*140;
 const line=values.map((n,i)=>(i?'L':'M')+(16+i*60)+' '+y(n)).join(' ');
 return <section className={s.graph}><h2>{(en?"Dune vs. Dune 2":"Duna vs. Duna 2")}</h2><p>{(en?"US and Canada · first 8 weekends":"USA a Kanada · prvních 8 víkendů")}</p>
 <div className={s.switcher}>{[(en?"Cumulative":"Kumulativně"),(en?"Weekend":"Za víkend")].map((l,i)=><button key={l} aria-pressed={total===!i} onClick={()=>toggle(!i)}>{l}</button>)}</div>
 <div className={s.result} aria-live="polite"><strong>{cash(values[point])}</strong> {point+1}{(en?" · weekend ending ":". víkend · ")}{['3. 3.','10. 3.','17. 3.','24. 3.','31. 3.','7. 4.','14. 4.','21. 4.'][point]} 2024</div>
 <div className={s.duo}><b>{(en?"Dune 2 · ":"Duna 2 · ")}{cash(values[point])}</b><b>{(en?"Dune · ":"Duna · ")}{cash(base[point])}</b></div>
 <div className={s.chart}><svg viewBox="0 0 452 160" aria-hidden="true">
 <defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#7851ee" stopOpacity=".32"/><stop offset="1" stopColor="#7851ee" stopOpacity=".02"/></linearGradient></defs>
 {[8,43,78,113,148].map(a=><path key={a} d={'M0 '+a+'H452'} stroke="#dfdee9" strokeDasharray="3 4"/>)}
 <path d={line+' L436 148H16Z'} fill="url(#wash)"/><path d={base.map((v,i)=>(i?'L':'M')+(16+i*60)+' '+y(v)).join(' ')} stroke="#008d80" strokeWidth="3" strokeDasharray="6 3" fill="none"/><circle cx={16+60*point} cy={y(base[point])} r="5" fill="#008d80"/><path d={line} fill="none" stroke="#6740de" strokeWidth="3.5" strokeLinejoin="round"/>
 <path d={'M'+(16+point*60)+' 8V148'} stroke="#7851ee" strokeDasharray="4 3"/>
 {values.map((v,i)=><circle key={i} cx={16+i*60} cy={y(v)} r={point===i?6:4} fill={point===i?'#6139cf':'white'} stroke="#6139cf" strokeWidth="2"/>)}</svg>
 <div>{values.map((v,i)=><button key={i} aria-label={i+1+(en?" · weekend ":". víkend ")+cash(v)} aria-pressed={point===i} onMouseEnter={()=>pick(i)} onClick={()=>pick(i)} onFocus={()=>pick(i)}>{i+1}.</button>)}</div></div>
 <div className={s.insight}><b>{(values[point]/base[point]).toLocaleString(en?'en-US':'cs-CZ',{maximumFractionDigits:2})}{(en?"× the gross of the first film":"× tolik co první díl")}</b>
 <p>{(en?"On its second weekend the sequel dropped 44%, compared with 62% for the original. Weekends are aligned by release.":"Za druhý víkend klesly tržby pokračování o 44 %, zatímco první díl ztratil 62 %. Srovnáváme stejné pořadí víkendů od premiéry.")}</p></div></section>
}
type Props={rows:Item[];years:Item[][];date:string;back:string|null;art:Artwork[];en:boolean;currentYear:number;history:Weeks;initialTab:number};
export default function Preview(props:Props){
 return <Market.Provider value={{history:props.history,en:props.en}}><Dashboard {...props}/></Market.Provider>
}
function Dashboard({rows,years,date,back,initialTab,art,en,currentYear}:Props){
 const cash=moneyFormat(en);
 const [tab,choose]=useState(initialTab),[yr,year]=useState(0),[scenario,model]=useState(1);
 const [pair,change]=useState([art[0].title,art[2].title]);
 const [target,focus]=useState<{k:number;t:string}>({k:0,t:''});
 function open(title:string){
  change([title,pair.find(t=>t!==title)||art[1].title]);choose(4);
  window.scrollTo({top:0});
 }
 const items=tab===0?rows:years[tab===2?3:yr];
 const profit=715.206195*[.35,.45,.5][scenario]-190-[130,100,80][scenario];
 const duneStyle={backgroundImage:'linear-gradient(90deg,rgba(17,11,30,.97),rgba(22,12,31,.54) 52%,rgba(18,10,26,.06)),url("'+(back||'https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJvTgQWNSrOhHX9c.jpg')+'")'};
 return <div lang={en?"en":"cs"} className={s.page}>
 <div className={s.top}><h1>Box Office<span>.</span></h1><small>{en?'THEATRICAL GROSSES':'TRŽBY V KINECH'}</small></div>
 <nav>{[(en?"Weekend":"Víkend"),(en?"Global":"Svět"),(en?"Records":"Rekordy"),(en?"Analysis":"Rozbor"),(en?"Compare":"Porovnat")].map((v,i)=><button key={v}  aria-pressed={tab===i} onClick={()=>{choose(i);window.history.replaceState(null,"",location.pathname+["","?tab=rok","?tab=vse","?detail=1","?tab=compare"][i])}}>{v}</button>)}</nav>
 <Search art={art} films={years.flat()} open={open}/>
 {tab===4?<Compare art={art} pair={pair} change={change} jump={(k,t)=>{focus({k,t});choose(0);setTimeout(()=>document.getElementById('week-table')?.scrollIntoView(),100)}}/>:tab===0?<Pulse target={target} compare={open} art={art} detail={()=>{choose(3);window.scrollTo(0,0)}}/>:tab!==3?<>
 <div className={s.grid}><section><div className={s.heading}><h2>{[(en?"Weekend grosses":"Víkendové tržby"),(en?"Worldwide grosses":"Světové tržby"),(en?"Highest-grossing films":"Nejvýdělečnější filmy")][tab]}</h2>{tab===1&&<select aria-label={(en?"Release year":"Rok premiéry")} value={yr} onChange={e=>year(+e.target.value)}>{[currentYear,currentYear-1,currentYear-2].map((n,i)=><option key={i} value={i}>{n}</option>)}</select>}</div>
 <p>{tab===0?(en?"US and Canada · weekend ending ":"USA a Kanada · víkend do ")+date:tab===1?(en?"Lifetime totals by release year":"Podle roku premiéry · celkové tržby"):(en?"Worldwide · not adjusted for inflation":"Celosvětově · bez úpravy o inflaci")}</p>
 <div className={s.labels}><span>#</span><span>Film</span><span>{tab?(en?"Global":"Svět"):(en?"Weekend":"Víkend")}</span><span>{tab?(en?"Budget":"Rozpočet"):(en?"Domestic":"USA celkem")}</span></div>
 {items.map((m,i)=>{
 const body=<><strong>{i+1}</strong><div>{m.image&&<img src={m.image.replace('/original/','/w185/')} alt=""/>}<div><b>{m.name}</b><p>{m.sub}</p></div></div><div>{cash(m.value)}<i style={{width:100*(m.value||0)/(items[0]?.value||1)+'%'}}/></div><span>{typeof m.extra==='number'?cash(m.extra):m.extra||'—'}</span></>;
 return m.slug?<a key={i} className={s.row} href={(en?'/en':'')+'/movie/'+m.slug+'#box-office'}>{body}</a>:<div className={s.row} key={i}>{body}</div>})}
 <p>{(en?"Source · ":"Zdroj · ")}{tab?(en?"KrálFilmu database":"Databáze KrálFilmu"):'IMDb / Box Office Mojo'} · USD</p></section>
 <aside><small>{(en?"ANALYSIS / DUNE 2":"ANALÝZA　 /　 DUNA 2")}</small><Graph/><button className={s.link} onClick={()=>choose(3)}>{(en?"Budget and returns →":"Rozpočet a návratnost　→")}</button></aside></div></>:<>
 <div className={s.hero} style={duneStyle}><small>{(en?"FINANCIALS / 2024":"FINANČNÍ DETAIL　 /　 2024")}</small><strong>{(en?"Dune: Part Two":"Duna: Část druhá")}</strong><span>Denis Villeneuve　·　Sci-fi</span></div>
 <div className={s.stats}>{[[(en?"Worldwide":"Celosvětově"),(en?"$715.2M":"715,2 mil. $")],[(en?"Production":"Výroba"),(en?"$190M":"190 mil. $")],[(en?"US and Canada":"USA a Kanada"),(en?"$282.7M":"282,7 mil. $")],[(en?"International":"Ostatní trhy"),(en?"$432.5M":"432,5 mil. $")]].map(([l,v])=><div key={l}>{l}<b>{v}</b></div>)}</div>
 <div className={s.grid}><Graph/><aside><small>{(en?"ILLUSTRATIVE MODEL":"MODELOVÝ VÝPOČET")}</small><h2>{(en?"Return on investment":"Návratnost")}</h2><p>{(en?"Worldwide gross was 3.76 times the production budget.":"Tržby odpovídají 3,76násobku rozpočtu.")}</p>
 <div className={s.switcher}>{[(en?"Low":"Opatrný"),(en?"Base":"Střední"),(en?"High":"Příznivý")].map((v,i)=><button key={v} aria-pressed={scenario===i} onClick={()=>model(i)}>{v}</button>)}</div>
 <div className={s.result}><strong style={{color:profit<0?'#b82e48':'#087557'}}>{profit>0?'+':''}{(100*profit/(190+[130,100,80][scenario])).toLocaleString(en?'en-US':'cs-CZ',{maximumFractionDigits:1})} %</strong> ROI</div>
 <p>{(en?"Assumed studio share of ":"Model počítá s podílem studia ")}{[35,45,50][scenario]}{(en?" % and marketing spend of $ ":" % a marketingem ")}{[130,100,80][scenario]}{(en?" million. The model covers theatrical income, production and marketing only.":" mil. $. Výsledek porovnává příjem z kin s výrobou a marketingem. Další příjmy a náklady nezahrnuje.")}</p><br/><b>{(en?"Modelled break-even gross":"Hranice rentability v modelu")}</b><div className={s.result}><strong>{cash((190+[130,100,80][scenario])*1000000/[.35,.45,.5][scenario])}</strong></div><p>{(en?"Studio share · ":"Podíl studia z kin · ")}{cash(715206195*[.35,.45,.5][scenario])}</p><p>{(en?"Production and marketing · ":"Výroba a marketing · ")}{cash(1000000*(190+[130,100,80][scenario]))}</p><p>{(en?"Modelled balance · ":"Modelový rozdíl · ")}{cash(profit*1000000)}</p><br/><b>{(en?"Actual profit is unknown.":"Skutečný zisk není znám.")}</b></aside></div></>}
 {tab!==0&&tab!==4&&<footer><a href="https://www.the-numbers.com/movie/Dune-(2020)">{(en?"Dune · The Numbers ↗":"Duna · The Numbers ↗")}</a>{(en?"　 / Dune 2　":"　 /　 Duna 2　")}<a href="https://www.the-numbers.com/movie/Dune-Part-Two-(2024)">The Numbers ↗</a>{(en?"　· Images TMDB":"　·　Fotografie TMDB")}</footer>}
 </div>
}
