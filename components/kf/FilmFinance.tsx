'use client';
import {useState} from 'react';
import s from './FilmProfile.module.css';
export type Finance={budget:number;world:number;domestic:number;intl:number;rank?:number;weekend?:string;report?:boolean};
export default function FilmFinance({data:d,en}:{data:Finance;en:boolean}){
 const [region,set]=useState(0);
 const num=(n:number,digits=1)=>n.toLocaleString(en?'en-US':'cs-CZ',{maximumFractionDigits:digits});
 const money=(n:number)=>n>=1e9?num(n/1e9,2)+(en?'B USD':' mld. $'):num(n/1e6,n<1e6?3:1)+(en?'M USD':' mil. $');
 const t=(cs:string,eng:string)=>en?eng:cs;
 const target=d.report?825e6/.46:d.budget*2.5;
 const cells=[
   [t('Celosvětové tržby','Worldwide'),d.world?money(d.world):''],
   [t('Rozpočet · odhad','Estimated budget'),d.budget?money(d.budget):''],
   [t('Tržby / rozpočet','Gross / budget'),d.world&&d.budget?num(d.world/d.budget)+'×':''],
   [t('Víkend v USA','US weekend'),d.rank?'#'+d.rank:''],
   ['USA / Canada',d.domestic?money(d.domestic):''],
   [t('Zahraničí','International'),d.intl?money(d.intl):'']
 ].filter(c=>c[1]);
 // KrálFilmu editorial report, 27 Dec 2026. Historic opening weekends, USD millions.
 const [first,second]=[[977.2,262.6],[365,118],[612.2,144.6]][region];
 return <section className={s.section} id="box-office">
  <div className={s.heading}><h2>Box Office</h2><small>{d.weekend?t('Víkend do ','Weekend ending ')+d.weekend+' · ':''}USD</small></div>
  <div className={s.totals}>{cells.map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
  <div className={s.analysis}>
   {d.report&&<div><h3>{t('Víkendové tržby','Weekend gross')}</h3>
    <div className={s.switcher}>{[t('Svět','Worldwide'),t('USA a Kanada','US & Canada'),t('Zahraničí','International')].map((x,i)=><button key={x} aria-pressed={i===region} onClick={()=>set(i)}>{x}</button>)}</div>
    <div aria-live="polite">{[first,second].map((n,i)=><div key={i}><div className={s.line}>{en?'Weekend '+(i+1):(i+1)+'. víkend'} {i===1&&<em>−{num((1-second/first)*100)} %</em>}<b>{money(n*1e6)}</b></div><div className={s.track}><div style={{width:n/first*100+'%'}}/></div></div>)}</div>
    <small>{t('Odhady z 27. 12. 2026 · bez pracovních dnů','Estimates on 27 Dec 2026 · weekends only')}</small>
   </div>}
   {target>0&&d.world>0&&<div className={s.model}><h3>{t('Kdy se film zaplatí?','Break-even estimate')}</h3>
    <small>{t('Odhad potřebných celosvětových tržeb z kin','Estimated worldwide gross needed')}</small>
    <strong>{money(target)}</strong><div className={s.track}><div style={{width:Math.min(100,d.world/target*100)+'%'}}/></div>
    <small>{num(d.world/target*100,0)} % {t('odhadu','of estimate')}</small>
    <p>{d.report?t('Model počítá s náklady 825 mil. $ a podílem studia 46 %. Dražší scénář vychází na 2,53 mld. $.','Model assumes $825M in costs and a 46% studio share. A higher-cost scenario puts the threshold at $2.53B.'):t('Orientační hranice je 2,5× výrobní rozpočet. Skutečný zisk závisí i na marketingu a podílu kin.','Rule of thumb based on 2.5× production budget. Actual profit depends on marketing and theater shares.')}</p>
   </div>}
  </div>
  <a className={s.compare} href={en?'/en/compare':'/box-office/porovnanie'}>{t('Porovnat s dalším filmem','Compare movies')} →</a>
 </section>
}
