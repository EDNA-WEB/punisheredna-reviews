'use client';
import TmdbPicker from './TmdbPicker';
import { useState } from 'react';
import { uploadEditorialImage } from '@/lib/editorUpload';
import { picture, ratios, type Picture } from '@/lib/editorBlocks';
import s from './Studio.module.css';

export default function MediaShelf({images,multiple,onChange,busy,onBusy}:{images:Picture[];multiple:boolean;onChange:(pics:Picture[])=>void;busy:boolean;onBusy:(v:boolean)=>void}){
  const [library,setLibrary]=useState<string[]>([]);
  const [cursor,setCursor]=useState('');
  const [open,setOpen]=useState(false);
  const [message,setMessage]=useState('');
  const [failed,setFailed]=useState<File[]>([]);
  const [progress,setProgress]=useState('');
  async function load(next=''){
    setOpen(true);setMessage('');
    try{
      const r=await fetch('/api/admin/news/upload-image?cursor='+encodeURIComponent(next),{cache:'no-store'});
      const data=await r.json();
      if(!r.ok)throw Error(data.error);
      setLibrary(old=>[...new Set<string>([...old,...data.urls])]);
      setCursor(data.cursor||'');
      if(!data.urls.length)setMessage('Knihovna je zatím prázdná.');
    }catch(e){setMessage(e instanceof Error?e.message:'Chyba knihovny');}
  }
  function select(url:string,title=''){
    if(images.some(p=>p.url===url))return;
    if(multiple && images.length>=40){setMessage('Galerie může obsahovat 40 obrázků.');return;}
    const image={...picture(url),alt:title,source:title?'TMDB':''};
    onChange(multiple?[...images,image]:[image]);
    if(!multiple)setOpen(false);
  }
  async function upload(files:File[]){
    if(!files.length || busy)return;
    if(files.length+(multiple?images.length:0)>40){setMessage('Rozdělte soubory do více galerií (max. 40).');return;}
    onBusy(true);setMessage('');
    const bad:File[]=[], errors:string[]=[], urls:string[]=[];
    try{
      for(const file of files){
        setProgress('Nahrávám '+(urls.length+bad.length+1)+' / '+files.length);
        try{urls.push(await uploadEditorialImage(file));}catch(e){bad.push(file);errors.push(file.name+' — '+(e instanceof Error?e.message:'chyba'));}
      }
      if(urls.length){
        setLibrary(old=>[...urls,...old]);
        onChange([...(multiple?images:[]),...urls.map(picture)]);
      }
    }finally{setProgress('');setFailed(bad);setMessage(errors.join('\n'));onBusy(false);}
  }
  return <div className={s.media}>
    <TmdbPicker pick={select}/>
    <div className={s.row}>
      <label className={s.upload}>{multiple?'Nahrát fotografie':'Nahrát fotografii'}
        <input hidden type="file" accept="image/*" multiple={multiple} disabled={busy} onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value='';void upload(files);}}/>
      </label>
      <button type="button" onClick={()=>open?setOpen(false):load()}>{open?'Zavřít knihovnu':'Knihovna médií'}</button>
    </div>
    <div role="status">{progress || message}</div>
    {!!failed.length && <button type="button" disabled={busy} onClick={()=>upload(failed)}>Opakovat neúspěšné ({failed.length})</button>}
    {open && <div className={s.shelf}>
      {library.map(url=><button type="button" key={url} onClick={()=>select(url)} disabled={busy||images.some(p=>p.url===url)} aria-label="Vložit fotografii"><img src={url.replace('/upload/','/upload/w_200,c_limit/')} alt="" loading="lazy"/></button>)}
      {cursor && <button type="button" onClick={()=>load(cursor)}>Další</button>}
    </div>}
    {images.map((p,i)=>{
      const edit=(patch:Partial<Picture>)=>onChange(images.map((v,j)=>j===i?{...v,...patch}:v));
      return <div className={s.asset} key={i}>
        <img src={p.url} alt={p.alt} style={{width:'100%',aspectRatio:p.ratio,objectFit:'cover',objectPosition:p.x+'% '+p.y+'%'}}/>
        <div className={s.row}>
          <select aria-label="Výřez" value={p.ratio} onChange={e=>edit({ratio:e.target.value})}>{ratios.map(r=><option key={r} value={r}>{r==='auto'?'Originál':r.replace('/',':')}</option>)}</select>
          {i>0 && <button type="button" onClick={()=>{const copy=[...images];[copy[i-1],copy[i]]=[copy[i],copy[i-1]];onChange(copy);}}>Posunout výš</button>}
          <button type="button" onClick={()=>onChange(images.filter((_,j)=>i!==j))}>Odebrat</button>
        </div>
        {p.ratio!=='auto' && <div className={s.row}>
          <label>Vodorovně<input type="range" min="0" max="100" value={p.x} onChange={e=>edit({x:+e.target.value})}/></label>
          <label>Svisle<input type="range" min="0" max="100" value={p.y} onChange={e=>edit({y:+e.target.value})}/></label>
        </div>}
        {(['alt','caption','source','rights'] as const).map((field,j)=><input key={field} placeholder={['Alternativní text','Popisek','Zdroj','Autor / licence'][j]} aria-label={['Alternativní text','Popisek','Zdroj','Autor / licence'][j]} value={p[field]} onChange={e=>edit({[field]:e.target.value})}/>)}
      </div>;
    })}
  </div>;
}
