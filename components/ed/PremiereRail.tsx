'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { EdImg } from './ui';
import { Chevron } from './TrailerIcons';
import type { EdPoster } from './EdHome';
import s from './Magazine.module.css';

export default function PremiereRail({items,en=false}:{en?:boolean;items:EdPoster[]}) {
  const rail = useRef<HTMLDivElement>(null);
  const [expanded,setExpanded] = useState(false);
  const [range,setRange] = useState([1,Math.min(6,items.length)]);
  const year = items[0]?.date?.slice(0,4);
  useEffect(()=>{
    const el=rail.current;
    if (!el || expanded) return;
    function update(){
      if (!el) return;
      const bounds=el.getBoundingClientRect();
      const visible=Array.from(el.children).map((child,i)=>{
        const rect=child.getBoundingClientRect();
        const mid=(rect.left+rect.right)/2;
        return mid>=bounds.left && mid<=bounds.right ? i+1 : 0;
      }).filter(Boolean);
      if (visible.length) setRange([visible[0],visible[visible.length-1]]);
    }
    const observer=new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll',update,{passive:true});
    update();
    return ()=>{observer.disconnect();el.removeEventListener('scroll',update);};
  },[expanded,items]);
  function move(direction:number) {
    const el=rail.current;
    if(!el || el.children.length<2) return;
    const step=el.children[1].getBoundingClientRect().left-el.children[0].getBoundingClientRect().left;
    el.scrollBy({left:direction*step*Math.max(1,Math.floor((el.clientWidth+parseFloat(getComputedStyle(el).gap)+1)/step)),
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  return <section aria-label={en?'Upcoming releases':'Brzy v kinech'}>
    <div className="cinema-links">
      <h2 className={s.heading}><Link href={en?'/en/cinema':'/kino'}>{en?'Coming to Czech cinemas':'Brzy v kinech'}</Link></h2>
      <Link href={en?'/en/cinema?year='+year:'/kino/rocny-prehlad?year='+year}>{en?'Releases '+year:'Premiéry '+year} ›</Link>
    </div>
    <div id="kino-vyber" ref={rail} className={s.posters+(expanded?' '+s.expanded:'')}>
      {items.map(p=><Link key={p.href} href={p.href} prefetch={false}>
        {p.image ? <EdImg src={p.image} className={s.poster} /> : <span className="cinema-missing">{p.title}</span>}
        <b>{p.title}</b><small>{[p.badge,p.meta].filter(Boolean).join(' · ')}</small>
      </Link>)}
    </div>
    <div className={s.railControls}>
      <button className={s.railView} aria-controls="kino-vyber" aria-expanded={expanded} onClick={()=>{
        if(expanded) rail.current?.closest('section')?.scrollIntoView({block:'start'});
        setExpanded(!expanded);
      }}>{expanded?(en?'Show less':'Sbalit výběr'):(en?'Show all (':'Zobrazit vše (')+items.length+')'}</button>
      <div className={s.railButtons} hidden={expanded}>
        <span aria-live="polite">{range[0]}–{range[1]} / {items.length}</span>
        <button aria-label={en?'Previous releases':'Předchozí premiéry'} disabled={range[0]===1} onClick={()=>move(-1)}><Chevron back /></button>
        <button aria-label={en?'Next releases':'Další premiéry'} disabled={range[1]===items.length} onClick={()=>move(1)}><Chevron /></button>
      </div>
    </div>
  </section>;
}
