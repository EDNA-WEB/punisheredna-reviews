'use client';
import {useState,useRef} from 'react';
import {blank,labels,serialize,splitBlocks,templates,grid,type Block,type Kind} from '@/lib/editorBlocks';
import DataEditor from './data/DataEditor';
import {example} from '@/lib/dataStory';
import ArticleEditor from './ArticleEditor';
import MediaShelf from './MediaShelf';
import s from './Studio.module.css';

type Item=Block & {keyId:number};
export default function EditorialStudio({value,onChange,busy,onBusy,en=false}:{en?:boolean;value:string;onChange:(raw:string)=>void;busy:boolean;onBusy:(v:boolean)=>void}){
 const counter=useRef(0);
 const item=(b:Block)=>({...b,keyId:counter.current++});
 const [blocks,set]=useState(()=>splitBlocks(value).map(item));
 const [source,toggle]=useState(false);
 const [removed,remember]=useState<{block:Item,index:number}|null>(null);
 function commit(next:Item[]){
   set(next);
   onChange(serialize(next.map(({kind,text,heading,images})=>({kind,text,heading,images}))));
 }
 function add(index:number,list:Block[]){
   const next=blocks.slice();
   next.splice(index,0,...list.map(item));
   commit(next);
 }
 function insert(index:number){
   return <select value="" aria-label="Vložit blok" onChange={e=>add(index,[e.target.value==='data'?blank('data',JSON.stringify(example('table',crypto.randomUUID()))):blank(e.target.value as Kind)])}>
     <option disabled value="">＋ Vložit blok</option>
     {Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}
   </select>;
 }
 return <fieldset className={s.root} disabled={busy}>
 <div className={s.row}>
 <button type="button" aria-pressed={!source} onClick={()=>{if(source){set(splitBlocks(value).map(item));remember(null);toggle(false)}}}>Bloky</button>
 <button type="button" aria-pressed={source} onClick={()=>toggle(true)}>Markdown</button>
 {!source&&<select value="" aria-label="Připojit šablonu" onChange={e=>{
   const list=templates[e.target.value]();
   if(!value.trim())commit(list.map(item));else add(blocks.length,list);
 }}><option disabled value="">＋ Připojit šablonu</option>{Object.keys(templates).map(k=><option key={k}>{k}</option>)}</select>}
 {removed&&!source&&<button type="button" onClick={()=>{add(removed.index,[removed.block]);remember(null)}}>Vrátit smazaný blok</button>}
 </div>
 {source?<ArticleEditor onBusy={onBusy} value={value} onChange={onChange}/>:<>
 {blocks.map((b,i)=>{
  const change=(patch:Partial<Block>)=>commit(blocks.map(o=>o===b?{...b,...patch}:o));
  const move=(to:number)=>{const a=blocks.slice();a.splice(i,1);a.splice(to,0,b);commit(a)};
  const mediaOnly=['photo','gallery','wide','compare'].includes(b.kind);
  const help:Record<string,string>={film:'Název;režie;hvězdy 0–5;/film/slug;pořadí',podium:'Tři řádky od vítěze. Název;režie;hvězdy 0–5;/film/slug',timeline:'Datum;událost na každém řádku',pros:'Plusy a mínusy oddělte řádkem ---',columns:'Sloupce oddělte řádkem ---'};
  const data=grid(b.text);
  const write=(rows:string[][])=>change({text:rows.map(r=>r.join('\t')).join('\n')});
  return <section className={s.card} key={b.keyId}>
   <div className={s.row}><strong>{i+1} · {labels[b.kind]}</strong>
    <button type="button" aria-label="Nahoru" disabled={!i} onClick={()=>move(i-1)}>↑</button>
    <button type="button" aria-label="Dolů" disabled={i===blocks.length-1} onClick={()=>move(i+1)}>↓</button>
    <button type="button" onClick={()=>add(i+1,[b.kind==='data'?{...b,text:JSON.stringify({...JSON.parse(b.text),id:crypto.randomUUID()})}:b])}>Kopie</button>
    <button type="button" onClick={()=>{remember({block:b,index:i});commit(blocks.filter(o=>o!==b))}}>Odebrat</button>
   </div>
   {b.kind==='data'?<DataEditor raw={b.text} en={en} save={text=>change({text})}/>:<>
   {!['text','heading','question','photo'].includes(b.kind)&&<input aria-label="Popisek bloku" value={b.heading} placeholder={b.kind==='quote'?'Autor citace':'Nadpis bloku'} onChange={e=>change({heading:e.target.value})}/>}
   {(mediaOnly||['film','podium'].includes(b.kind))&&<MediaShelf images={b.images} multiple={['gallery','compare','podium'].includes(b.kind)} onChange={images=>change({images})} busy={busy} onBusy={onBusy}/>}
   {!mediaOnly&&<>{help[b.kind]&&<small>{help[b.kind]}</small>}
    <textarea lang="cs" spellCheck aria-label={labels[b.kind]} rows={b.kind==='text'?7:b.kind==='heading'?1:3} value={b.text} onChange={e=>change({text:e.target.value})}
      placeholder={b.kind==='chart'?'Každý údaj na nový řádek, např. Česko;125,5':b.kind==='table'?'Vložte data z Excelu, první řádek tvoří záhlaví':b.kind==='text'?'Text článku · podporuje Markdown':labels[b.kind]}/>
    {b.kind==='table'&&<><div className={s.grid}>{data.map((r,y)=><div key={y}>{r.map((v,x)=><input key={x} aria-label={`Řádek ${y+1}, sloupec ${x+1}`} value={v} onChange={e=>{r[x]=e.target.value.replace(/;/g,',');write(data)}}/>)}</div>)}</div>
    <div className={s.row}><button type="button" onClick={()=>write([...data,data[0].map(()=>'')])}>＋ Řádek</button><button type="button" onClick={()=>write(data.map(r=>[...r,'']))}>＋ Sloupec</button></div></>}
   </>}
   </>}
   {insert(i+1)}
  </section>;
 })}
 {!blocks.length&&insert(0)}
 </>}
 </fieldset>;
}
