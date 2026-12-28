'use client';
import {useEffect,useRef,useState} from 'react';
import s from './FilmProfile.module.css';

export default function FilmGallery({images,full,title,en}:{images:string[];full?:string[];title:string;en:boolean}){
 const dialog=useRef<HTMLDialogElement>(null);
 const start=useRef<{x:number;y:number}|null>(null);
 const [index,setIndex]=useState<number|null>(null);
 const active=index!==null;
 const [expanded,expand]=useState(false);
 const move=(n:number)=>setIndex(i=>i===null?null:(i+n+images.length)%images.length);
 useEffect(()=>{
   if(!active)return;
   const el=dialog.current!;
   const old=document.documentElement.style.overflow;
   document.documentElement.style.overflow='hidden';
   el.showModal();
   return ()=>{el.close();document.documentElement.style.overflow=old};
 },[active]);
 return <section id="galerie" className={s.section}>
   <div className={s.heading}><h2>{en?'Photos':'Fotografie'}</h2>
   {images.length>3&&<button aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?(en?'Show less':'Skrýt'):(en?'All photos':'Celá galerie')} ({images.length})</button>}</div>
   <div className={s.photos} data-all={expanded}>
    {images.map((src,i)=><button type="button" key={i} onClick={()=>setIndex(i)} aria-haspopup="dialog" aria-label={(en?'Enlarge photo ':'Zvětšit fotografii ')+(i+1)}>
      <img src={src} loading="lazy" alt=""/>
    </button>)}
   </div>
   <dialog className={s.viewer} ref={dialog} aria-label={title} onCancel={e=>{e.preventDefault();setIndex(null)}}
    onKeyDown={e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}
    onClick={e=>{if(e.target===e.currentTarget)setIndex(null)}}
    onClose={()=>{if(!dialog.current?.open)setIndex(null)}}
    onTouchStart={e=>{const t=e.touches[0];start.current=e.touches.length===1?{x:t.clientX,y:t.clientY}:null}}
    onTouchCancel={()=>{start.current=null}}
    onTouchEnd={e=>{const a=start.current;start.current=null;if(!a||e.touches.length)return;
     const t=e.changedTouches[0], dx=a.x-t.clientX;if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(a.y-t.clientY)*1.4)move(Math.sign(dx))}}>
     <button type="button" className={s.close} onClick={()=>setIndex(null)} aria-label={en?'Close':'Zavřít'}>×</button>
     {index!==null&&<>
       <img key={index} src={full?.[index]||images[index]} alt={title+' — '+(index+1)} onError={e=>{if(e.currentTarget.getAttribute('src')!==images[index])e.currentTarget.src=images[index]}}/>
       {images.length>1&&<><button className={s.prev} onClick={()=>move(-1)} aria-label={en?'Previous photo':'Předchozí fotografie'}>‹</button>
       <button className={s.next} onClick={()=>move(1)} aria-label={en?'Next photo':'Další fotografie'}>›</button></>}
       <span aria-live="polite">{index+1} / {images.length}</span>
     </>}
   </dialog>
 </section>
}
