'use client';
import {useState} from 'react';
import {delta,localize,format,type Chart,type Col} from '@/lib/dataStory';
import s from './Figure.module.css';

const palette=['#7951df','#139994','#db8436','#4588d7','#dc5583','#8e9352'];
export default function Figure({chart,en=false}:{chart:Chart;en?:boolean}){
 const {rows,columns,title,note,source,view,legend,highlight}=localize(chart,en);
 const cols=columns.slice(1),t=(a:string,b:string)=>en?b:a;
 const [sort,set]=useState({j:-1,d:1}),[active,pick]=useState(0);
 const current=rows[active]||rows[0];
 const fmt=(n:number|null,c:Col=cols[0])=>format(n,c,en);
 const color=(i:number)=>cols[i]?.color||palette[i%palette.length];
 const sign=(v:number|null)=>v==null||!v?undefined:v>0?s.pos:s.neg;
 const sorted=[...rows];
 if(sort.j>=0)sorted.sort((a,b)=>{
  if(!sort.j)return sort.d*a.label.localeCompare(b.label,en?'en':'cs');
  const x=a.values[sort.j-1],y=b.values[sort.j-1];
  return x==null?y==null?0:1:y==null?-1:sort.d*(x-y);
 });
 function total(c:Col,j:number){
  const values=rows.map(r=>r.values[j]).filter((v):v is number=>v!=null);
  if(!values.length||!c.aggregate)return null;
  const sum=values.reduce((a,b)=>a+b,0);
  const change=c.aggregate==='change';
  return <>{change?t('Změna','Change'):c.aggregate==='mean'?t('Průměr','Mean'):t('Součet','Sum')} · {change?fmt(rows.length>1?delta(rows[0].values[j],rows[rows.length-1].values[j]):null,{label:'',percent:true}):fmt(c.aggregate==='mean'?sum/values.length:sum,c)}</>
 }
 const table=<div className={s.scroll} tabIndex={0}><table aria-label={title}><thead><tr>{columns.map((c,j)=><th key={j} scope="col" style={{textAlign:c.align||(j?'right':'left')}} aria-sort={sort.j!==j?'none':sort.d===1?'ascending':'descending'}><button type="button" onClick={()=>set({j,d:j===sort.j?-sort.d:1})}>{c.label} {sort.j===j?sort.d===1?'↑':'↓':'↕'}</button></th>)}</tr></thead>
 <tbody>{sorted.map(r=><tr key={r.i} className={highlight===r.i?s.tint:''}><th scope="row" style={{textAlign:columns[0].align||'left'}}>{r.label}</th>{r.values.map((v,j)=>{const c=cols[j];return <td key={j} className={c.sign?sign(v):''} style={{textAlign:c.align||'right',fontWeight:c.highlight?800:undefined,color:c.sign&&v?undefined:c.color}}>{fmt(v,c)}</td>})}</tr>)}</tbody>
 {cols.some(c=>c.aggregate)&&<tfoot><tr><th>{t('Přehled','Summary')}</th>{cols.map((c,j)=><td key={j}>{total(c,j)}</td>)}</tr></tfoot>}</table></div>;
 const wf=view==='waterfall',ring=view==='donut',horizontal=['bar','comparison','ranking'].includes(view);
 let sum=0,lo=0,hi=0;
 const points=rows.map(r=>{
  const start=sum;
  if(r.values[0]!=null)sum+=r.values[0];
  for(const n of r.values)if(n!=null){lo=Math.min(lo,wf?sum:n);hi=Math.max(hi,wf?sum:n)}
  return {...r,start,end:sum};
 });
 const range=hi-lo||1,y=(n:number)=>160*(hi-n)/range;
 const width=Math.max(112,cols.length*58,Math.min(172,Math.floor(520/rows.length))),mid=width/2;
 const details=(r:typeof current)=>r.label+' · '+cols.map((c,j)=>c.label+' '+fmt(r.values[j],c)).join(' · ');
 const events=(i:number)=>({onClick:()=>pick(i),onMouseEnter:()=>pick(i),onFocus:()=>pick(i)});
 const cards=['metric','trend','duel','scenarios','roi','timeline'].includes(view);
 const line=(j:number)=>view==='line'||view==='area'||view==='combo'&&j===cols.length-1;
 function plot(){
 if(cards)return <div className={view==='timeline'?s.time:view==='scenarios'?s.cards+' '+s.scenarios:s.cards}>{rows.map(r=><div key={r.i} className={highlight===r.i?s.tint:''}><strong>{r.label}</strong>{r.values.map((v,j)=><div key={j}><small>{cols[j].label}</small><b style={{color:cols[j].sign?undefined:color(j)}} className={cols[j].sign||view==='trend'||view==='roi'?sign(v):''}>{view==='trend'&&v?(v>0?'↗ ':'↘ '):''}{fmt(v,cols[j])}</b>{view==='roi'&&v!=null&&<meter min={Math.min(-100,lo)} max={Math.max(100,hi)} value={v} low={0} high={0} optimum={100}/>}</div>)}</div>)}</div>;
 if(ring)return <div className={s.ring}><svg viewBox="0 0 120 120" aria-hidden="true">{points.map(r=><circle key={r.i} cx="60" cy="60" r="46" pathLength="100" transform="rotate(-90 60 60)" fill="none" stroke={color(r.i)} strokeWidth={current.i===r.i?20:15} strokeDasharray={100*(r.values[0]||0)/sum+' 100'} strokeDashoffset={-100*r.start/sum} {...events(r.i)}/>)}</svg><div>{rows.map(r=><button type="button" key={r.i} {...events(r.i)}><i style={{background:color(r.i)}}/>{r.label} · {fmt(r.values[0])}</button>)}</div></div>;
 if(horizontal)return <div>{(view==='ranking'?[...rows].sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity)):rows).map((r,i)=><button type="button" key={r.i} {...events(r.i)} className={s.bar+(highlight===r.i?' '+s.tint:'')}><strong>{view==='ranking'?(i+1)+'. ':''}{r.label}</strong>{r.values.map((v,j)=><span key={j}><span><i style={{left:100*(Math.min(0,v||0)-lo)/range+'%',width:100*Math.abs(v||0)/range+'%',background:color(j)}}/></span>{fmt(v,cols[j])}</span>)}</button>)}</div>;
 return <div className={s.scroll} tabIndex={0}><div className={s.plot}>
 <div className={s.axis}>{[hi,(hi+lo)/2,lo].map((n,i)=><span key={i}>{fmt(n)}</span>)}</div>
 {points.map((r,i)=><button type="button" key={i} style={{width}} {...events(i)} aria-label={details(r)} className={current.i===i||highlight===i?s.tint:''}>
 <svg width={width} height="160" viewBox={'0 0 '+width+' 160'} aria-hidden="true">
 {[0,80,160,y(0)].map((h,k)=><path key={k} d={'M0 '+h+'H'+width} stroke="currentColor" opacity={k===3 ? 0.5 : 0.15}/>)}
 {r.values.map((v,j)=>{
 if(v==null)return null;
 const n=wf?r.end:v,start=wf?r.start:0;
 const fill=wf?(v<0?'#ce4759':'#139994'):color(j);
 if(!line(j))return <rect key={j} x={width*(j+.18)/cols.length} width={width*.64/cols.length} y={Math.min(y(start),y(n))} height={Math.abs(y(n)-y(start))} fill={fill} rx="2"/>;
 return <g key={j}>{[-1,1].map(dir=>{
 const other=points[i+dir]?.values[j];if(other==null)return null;
 const path='M'+mid+' '+y(v)+'L'+(dir===1?width:0)+' '+y((v+other)/2);
 return <g key={dir}>{view==='area'&&<path d={path+'V'+y(0)+'H'+mid+'Z'} fill={fill} opacity=".15"/>}<path d={path} stroke={fill} strokeWidth="3" fill="none"/></g>})}<circle cx={mid} cy={y(v)} r="4" fill={fill}/></g>
 })}
 </svg><strong>{r.label}</strong>{r.values.map((v,j)=><span key={j}>{fmt(v,cols[j])}</span>)}</button>)}
 </div></div>
 }
 return <div className={s.figure} role="group" aria-label={title}>
 <div className={s.title}>{title}</div>
 {view==='table'?table:<>
 {!cards&&legend!==false&&!ring&&<div className={s.legend}>{wf?<>{t('＋ Přírůstek / − Úbytek','＋ Increase / − Decrease')} · {cols[0].label}</>:cols.map((c,i)=><span key={i}><i style={{background:color(i)}}/>{c.label}</span>)}</div>}
 {plot()}
 {!cards&&<div className={s.detail} aria-live="polite">{details(current)}{wf&&' · '+t('Průběžně ','Balance ')+fmt(points[current.i].end)}{ring&&current.values[0]!=null&&' · '+fmt(100*current.values[0]/sum,{label:'',percent:true})}</div>}
 {wf&&<strong>{t('Celkem','Total')} · {fmt(sum)}</strong>}
 <details><summary>{t('Zobrazit data','View data')}</summary>{table}</details></>}
 {note&&<div className={s.note}>{note}</div>}{source&&<small>{t('Zdroj','Source')} · {/^https?:\/\/[^\s]+$/.test(source)?<a href={source}>{source}</a>:source}</small>}
 </div>
}
