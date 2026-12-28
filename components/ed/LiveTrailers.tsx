'use client';

import { Chevron, PlayIcon } from './TrailerIcons';
import Link from 'next/link';
import styles from './Trailers.module.css';
import SwipeRail from './SwipeRail';
import { useEffect, useRef, useState } from 'react';
import TrailerButton from '../article/TrailerButton';
import type { EdVideo } from './EdHome';
import s from './Magazine.module.css';

export default function LiveTrailers({ initial,en=false }: { en?:boolean;initial: EdVideo[] }) {
  const [videos, setVideos] = useState(initial);
  const [preview,setPreview]=useState('');
  const frame=useRef<HTMLIFrameElement>(null);
  const [playing,setPlaying]=useState(false);
  const delay=useRef<number|undefined>(undefined);
  const end=useRef<number|undefined>(undefined);
  function stop(){
    window.clearTimeout(delay.current);
    window.clearTimeout(end.current);
    setPlaying(false);setPreview('');
  }
  function hover(id:string,type:string){
    stop();
    if(type!=='mouse'||!matchMedia('(min-width:851px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return;
    if((navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)return;
    delay.current=window.setTimeout(()=>{
      if(document.hidden||document.querySelector('.kf-modal'))return;
      setPreview(id);
      end.current=window.setTimeout(stop,7000);
    },550);
  }
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')stop()};
    window.addEventListener('keydown',escape);
    window.addEventListener('blur',stop);
    window.addEventListener('resize',stop);
    document.addEventListener('visibilitychange',stop);
    return ()=>{
      window.clearTimeout(delay.current);
      window.clearTimeout(end.current);
      window.removeEventListener('keydown',escape);
      window.removeEventListener('blur',stop);
      window.removeEventListener('resize',stop);
      document.removeEventListener('visibilitychange',stop);
    };
  },[]);
  useEffect(()=>{
    if(!preview)return;
    const origin='https://www.youtube-nocookie.com';
    function receive(event:MessageEvent){
      if(event.origin!==origin||!frame.current||event.source!==frame.current.contentWindow)return;
      try{
        const data=JSON.parse(event.data);
        const state=data.info?.playerState;
        if(state===1)setPlaying(true);
        if(state===0||data.event==='onError')stop();
      }catch{}
    }
    function listen(){
      frame.current?.contentWindow?.postMessage(JSON.stringify({event:'listening',id:preview}),origin);
    }
    window.addEventListener('message',receive);
    const timer=window.setInterval(listen,350);
    return ()=>{window.clearInterval(timer);window.removeEventListener('message',receive)};
  },[preview]);
  useEffect(()=>{
    if(!playing)return;
    window.clearTimeout(end.current);
    end.current=window.setTimeout(stop,10000);
  },[playing]);
  const perPage = 2;
  const pages = Math.ceil(videos.length / perPage);
  useEffect(() => {
    setVideos(initial);
    const controller = new AbortController();
    let next = Date.now() + 60000;
    let pending = false;
    const busy = () => document.hidden || document.querySelector('.kf-modal');
    async function refresh() {
      if (pending || Date.now() < next || busy()) return;
      pending = true;
      try {
        const response = await fetch('/api/trailers/latest?pages=3'+(en?'&lang=en':''), { signal: controller.signal });
        if (!response.ok) return;
        const latest = await response.json();
        if (busy() || controller.signal.aborted || !Array.isArray(latest)) return;
        if (latest.length) setVideos(latest);
        next = Date.now() + 20 * 60000;
      } catch { /* Keep the last working selection while offline. */ }
      finally { pending = false; }
    }
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [initial,en]);

  if (!videos.length) return null;
  return (
      <section className={s.trailers}>
        <div className={s.wrap}>
          <div className={styles.bar}>
            <h2 className={s.heading}>{en?'Trailers':'Trailery'}</h2>
            <Link href={en?'/en/trailers':'/trailery'} className={styles.all}>{en?'All trailers':'Všechny trailery'}<Chevron /></Link>
          </div>
          <SwipeRail en={en} trailers count={pages}>
            {Array.from({length:pages},(_,i)=><div className={s.clips} key={i} role="group" aria-label={en?`Trailers ${i+1} of ${pages}`:`Trailery ${i+1} z ${pages}`}>
            {videos.slice(i*perPage,(i+1)*perPage).map(v => {
              const [title, ...details] = v.title.split(' · ');
              return (
                <div key={v.youtubeId} className={s.clip}
                  onPointerEnter={e=>hover(v.youtubeId,e.pointerType)} onPointerLeave={stop}
                  onPointerCancel={stop} onClickCapture={stop}>
                  {preview===v.youtubeId&&<iframe ref={frame} data-playing={playing} className={styles.preview} tabIndex={-1}
                    title={en?'Silent preview':'Tichá ukázka'} aria-hidden="true"
                    src={'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v.youtubeId)+'?enablejsapi=1&origin='+encodeURIComponent(window.location.origin)+'&autoplay=1&mute=1&controls=0&playsinline=1&start=5&end=15&rel=0&disablekb=1'}
                    allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin"/>}
                  <TrailerButton youtubeId={v.youtubeId} title={v.title} className={styles.cardPlay}>
                    {v.image && <img src={v.image} alt="" loading="lazy" />}
                    <PlayIcon />
                  </TrailerButton>
                  <a href={v.href} title={v.title}>
                    {details.length > 0 && <small>{details.join(' · ')}</small>}
                    <b>{title}</b>
                  </a>
                </div>
              );
            })}
            </div>)}
          </SwipeRail>
        </div>
      </section>
  );
}
