'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Chevron} from './TrailerIcons';
import s from './Magazine.module.css';

function step(el:HTMLDivElement){
  const [first,second]=el.children;
  return second ? second.getBoundingClientRect().left-first.getBoundingClientRect().left : el.clientWidth;
}
function go(el:HTMLDivElement,page:number){
  el.scrollTo({left:step(el)*page,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

export default function SwipeRail({children,count,trailers=false,en=false}:{en?:boolean;children:ReactNode;count:number;trailers?:boolean}){
  const track=useRef<HTMLDivElement>(null);
  const [page,setPage]=useState(0);
  const [last,setLast]=useState(count-1);
  const label=en?(trailers?'trailers':'stories'):trailers?'trailery':'články';
  useEffect(()=>{
    const el=track.current;
    if(!el)return;
    let timer:number|undefined;
    let start:{x:number;y:number;page:number}|null=null;
    let suppressUntil=0;
    function update(){
      if(!el)return;
      const distance=step(el);
      if(distance<=0)return;
      const max=Math.min(count-1,Math.ceil((el.scrollWidth-el.clientWidth-1)/distance));
      setLast(max);
      setPage(el.scrollLeft>=el.scrollWidth-el.clientWidth-1?max:Math.max(0,Math.min(max,Math.round(el.scrollLeft/distance))));
    }
    function cancel(){
      window.clearTimeout(timer);
      start=null;
    }
    function begin(e:TouchEvent){
      cancel();
      suppressUntil=0;
      if(!el||e.touches.length!==1||el.scrollWidth<=el.clientWidth)return;
      const {clientX:x,clientY:y}=e.touches[0];
      start={x,y,page:Math.round(el.scrollLeft/step(el))};
      if(el.scrollLeft>=el.scrollWidth-el.clientWidth-1)start.page=Math.ceil((el.scrollWidth-el.clientWidth-1)/step(el));
    }
    function finish(e:TouchEvent){
      if(!el||!start||!e.changedTouches.length)return;
      const {x,y,page:from}=start;
      start=null;
      const dx=x-e.changedTouches[0].clientX;
      const dy=y-e.changedTouches[0].clientY;
      if(Math.abs(dx)<24||Math.abs(dx)<Math.abs(dy)*1.3)return;
      suppressUntil=performance.now()+400;
      // Let native momentum finish. Help short swipes that snapped back.
      timer=window.setTimeout(()=>{
        if(!el)return;
        const origin=Math.min(from*step(el),el.scrollWidth-el.clientWidth);
        if(Math.abs(el.scrollLeft-origin)<8)go(el,from+Math.sign(dx));
      },360);
    }
    function guard(e:MouseEvent){
      if(e.detail&&performance.now()<suppressUntil){e.stopPropagation();e.preventDefault()}
    }
    const observer=new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll',update,{passive:true});
    el.addEventListener('touchstart',begin,{passive:true});
    el.addEventListener('touchend',finish,{passive:true});
    el.addEventListener('touchcancel',cancel);
    el.addEventListener('click',guard,true);
    update();
    return ()=>{
      cancel();observer.disconnect();
      el.removeEventListener('scroll',update);
      el.removeEventListener('touchstart',begin);
      el.removeEventListener('touchend',finish);
      el.removeEventListener('touchcancel',cancel);
      el.removeEventListener('click',guard,true);
    };
  },[count]);
  return <>
    <div ref={track} role="region" aria-label={en?(trailers?'Latest trailers':'More stories'):trailers?'Nejnovější trailery':'Další články'} className={trailers?s.trailerTrack:s.tiles}>{children}</div>
    {last>0&&<div className={trailers?s.trailerNav:s.storyNav}>
      <button type="button" aria-label={(en?'Previous ':'Předchozí ')+label} disabled={page<=0} onClick={()=>track.current&&go(track.current,page-1)}><Chevron back/></button>
      <span aria-live="polite">{page+1} / {last+1}</span>
      <button type="button" aria-label={(en?'Next ':'Další ')+label} disabled={page>=last} onClick={()=>track.current&&go(track.current,page+1)}><Chevron/></button>
    </div>}
  </>;
}
