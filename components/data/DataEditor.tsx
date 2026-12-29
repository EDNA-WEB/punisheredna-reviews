'use client';
import {useState} from 'react';
import {validate,csv,views,example,type View,type Chart,type Col} from '@/lib/dataStory';
import Figure from './Figure';
import s from '../Studio.module.css';
export default function DataEditor({raw,en,save}:{raw:string;en:boolean;save:(v:string)=>void}){
 const [input,paste]=useState(''),[error,warn]=useState(''),[phone,mobile]=useState(false),[english,translate]=useState(en);
 let x:Chart;
 try{x=validate(JSON.parse(raw))}catch{return <div role="alert">Neplatný blok. Opravte JSON v Markdownu.</div>}
 function apply(data:unknown){
  try{save(JSON.stringify(validate(data)));warn('');return true}catch(e){warn((e as Error).message);return false}
 }
 function patch(v:Partial<Chart>){apply({...x,...v})}
 function col(i:number,v:Partial<Col>){patch({columns:x.columns.map((c,j)=>i===j?{...c,...v}:c)})}
 function load(){
  try{
   const json=input.trim().startsWith('{');
   const data=json?JSON.parse(input):csv(input,x.view,x.id);
   if(apply(json?data.kind==='data'?data.data:data:data))paste('');
  }catch(e){warn(e instanceof SyntaxError?'Neplatný JSON · '+e.message:(e as Error).message)}
 }
 return <div style={{minWidth:0}}>
 {!en?<><div className={s.row}>
 <select aria-label="Typ vizualizace" value={x.view} onChange={e=>patch({view:e.target.value as View})}>{Object.entries(views).map(([v,name])=><option key={v} value={v}>{name}</option>)}</select>
 <select aria-label="Vzor" value="" onChange={e=>paste(JSON.stringify(example(e.target.value as View,x.id),null,2))}><option disabled value="">Vložit vzor JSON…</option>{Object.entries(views).map(([v,name])=><option key={v} value={v}>{name}</option>)}</select>
 <button type="button" onClick={()=>paste(JSON.stringify(x,null,2))}>Upravit JSON</button>
 <button type="button" onClick={()=>paste('Film;Zhlédnutí\nA;1500000\nB;2100000')}>Vzor CSV</button></div>
 <textarea rows={input?7:2} value={input} aria-label="JSON nebo CSV" placeholder="JSON nebo CSV se záhlavím. Prázdná buňka znamená chybějící hodnotu." onChange={e=>paste(e.target.value)}/>
 <button type="button" disabled={!input.trim()} onClick={load}>Ověřit a nahradit tento blok</button>
 <details open><summary>Údaje · {x.id}</summary>
 {(['title','note','source'] as const).map((k,i)=><div key={k} className={s.row}>{['Titulek','Poznámka','Zdroj'][i]}
 <input style={{flex:'1 1 140px'}} aria-label={k} value={x[k]||''} onChange={e=>patch({[k]:e.target.value})}/>
 <input style={{flex:'1 1 140px'}} aria-label={k+' EN'} placeholder="English" value={x.en?.[k]||''} onChange={e=>patch({en:{...x.en,[k]:e.target.value}})}/></div>)}
 <label><input style={{width:'auto'}} type="checkbox" checked={x.legend!==false} onChange={e=>patch({legend:e.target.checked})}/> Legenda</label>
 <div style={{overflow:'auto'}}><table><thead><tr>{x.columns.map((c,j)=><th key={j} style={{minWidth:135}}>
 <input aria-label={'Název '+j} value={c.label} onChange={e=>col(j,{label:e.target.value})}/>
 <input placeholder="English" aria-label={'Label '+j} value={c.en||''} onChange={e=>col(j,{en:e.target.value})}/>
 {!!j&&<details><summary>Formát</summary>
 <input type="color" aria-label="Barva" value={c.color||'#7951df'} onChange={e=>col(j,{color:e.target.value})}/>
 <input placeholder="Jednotka" value={c.unit||''} onChange={e=>col(j,{unit:e.target.value})}/>
 <input placeholder="Unit EN" value={c.unitEn||''} onChange={e=>col(j,{unitEn:e.target.value})}/>
 {Object.entries({align:['left','center','right'],currency:['USD','EUR','CZK','GBP'],scale:['million','billion'],aggregate:['sum','mean','change']}).map(([k,options])=><select key={k} aria-label={k} value={String(c[k as keyof Col]||'')} onChange={e=>col(j,{[k]:e.target.value||undefined})}><option value="">{k}</option>{options.map(o=><option key={o}>{o}</option>)}</select>)}
 {(['percent','highlight','sign'] as const).map(k=><label key={k} style={{display:'block'}}><input type="checkbox" style={{width:'auto'}} checked={!!c[k]} onChange={e=>col(j,{[k]:e.target.checked})}/>{k}</label>)}
 <button type="button" onClick={()=>patch({columns:x.columns.filter((_,k)=>k!==j),rows:x.rows.map(r=>r.filter((_,k)=>k!==j) as typeof r)})}>− Sloupec</button></details>}</th>)}</tr></thead>
 <tbody>{x.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>
 <input type={j?'number':'text'} step="any" disabled={!!x.columns[j].difference} aria-label={'R'+i+' C'+j} placeholder="—" value={v??''} onChange={e=>{const rows=structuredClone(x.rows);if(j)rows[i][j]=e.target.value===''?null:Number(e.target.value);else rows[i][0]=e.target.value;patch({rows})}}/>
 {!j&&<input placeholder="Label EN" value={x.en?.labels?.[i]||''} onChange={e=>{const labels=x.en?.labels?.slice()||x.rows.map(a=>a[0]);labels[i]=e.target.value;patch({en:{...x.en,labels}})}}/>}</td>)}
 <td><button type="button" onClick={()=>patch({highlight:i===x.highlight?undefined:i})}>★</button><button type="button" onClick={()=>patch({highlight:undefined,rows:x.rows.filter((_,n)=>n!==i),en:{...x.en,labels:x.en?.labels?.filter((_,n)=>n!==i)}})}>−</button></td></tr>)}</tbody></table></div>
 <div className={s.row}><button type="button" onClick={()=>patch({rows:[...x.rows,['Nový',...x.columns.slice(1).map(()=>null)]],en:{...x.en,labels:x.en?.labels?.concat('New')}})}>＋ Řádek</button>
 <button type="button" onClick={()=>patch({columns:[...x.columns,{label:'Hodnota'}],rows:x.rows.map(r=>[...r,null])})}>＋ Sloupec</button></div>
 </details></>:<small>Shared figures and translations are edited in the Czech data block · {x.id}</small>}
 {error&&<div role="alert" style={{color:'#ad2242'}}>{error} Změna nebyla uložena.</div>}
 <div className={s.row}><button type="button" onClick={()=>mobile(!phone)}>{phone?'PC':'Mobil'}</button><button type="button" onClick={()=>translate(!english)}>{english?'CZ':'EN'}</button></div>
 <div style={{maxWidth:phone?360:'100%'}}><Figure chart={x} en={english}/></div>
 </div>
}
