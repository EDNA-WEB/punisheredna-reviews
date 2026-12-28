'use client';
import { useState, useEffect } from 'react';
import {allowed,capture,visitor} from './SourceTrail';
import SourceDialog from './SourceDialog';
import styles from './Reading.module.css';

export default function ReadBeacon({type,id}:{type:'news'|'blog';id:string}) {
  const [open,show]=useState(false);
  const [count,setCount]=useState<number|null>(null);
  useEffect(()=>{
    let sent=false,owner=false,enabled=false,finished=false;
    let last=performance.now(),input=last,elapsed=0,depth=0,lastSent=0;
    let info:ReturnType<typeof visitor>|undefined;
    const event=crypto.randomUUID();
    function sample(){
      const now=performance.now();
      if(enabled&&!document.hidden&&now-input<60000){
        const body=document.getElementById('ap-text');
        if(body){
          const rect=body.getBoundingClientRect();
          if(rect.height>0&&rect.top<innerHeight&&rect.bottom>0){
            elapsed+=Math.min(2000,now-last);
            depth=Math.max(depth,Math.min(100,Math.floor((innerHeight-rect.top)/rect.height*100)));
          }
        }
      }
      last=now;
    }
    function send(tick:boolean,active:boolean){
      if(owner||finished)return;
      if(tick&&(!enabled||!allowed()))return;
      const data=enabled?{...info,language:location.pathname.startsWith("/en/")?"en":"cs",event,tick,active,seconds:Math.floor(elapsed/1000),depth,trail:tick?undefined:capture()}:undefined;
      lastSent=performance.now();
      fetch('/api/article-read',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type,id,data}),keepalive:true,cache:'no-store'})
        .then(async r=>{if(r.status===200&&!finished){const result=await r.json();if(Number.isInteger(result.count)){owner=true;enabled=false;setCount(result.count)}}})
        .catch(()=>{});
    }
    function start(){
      if(document.hidden||owner)return;
      if(!allowed()){enabled=false;info=undefined}
      else if(!enabled){info=visitor();enabled=true;sent=false;elapsed=0;depth=0;last=performance.now()}
      if(!sent){sent=true;sample();send(false,true)}
    }
    function activity(){input=performance.now()}
    function hide(){sample();send(true,false)}
    function visibility(){if(document.hidden)hide();else{activity();start();if(enabled&&performance.now()-lastSent>1000)send(true,true)}}
    const timer=setTimeout(start,0);
    const interval=setInterval(()=>{
      if(!enabled||document.hidden)return;
      sample();
      if(performance.now()-lastSent>=20000&&performance.now()-input<60000)send(true,true);
    },1000);
    const actions=['scroll','pointerdown','keydown','touchmove'];
    actions.forEach(k=>window.addEventListener(k,activity,{passive:true}));
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',hide);
    window.addEventListener('privacy-consent-updated',start);
    return ()=>{
      clearTimeout(timer);clearInterval(interval);
      if(!document.hidden)hide();finished=true;
      actions.forEach(k=>window.removeEventListener(k,activity));
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',hide);
      window.removeEventListener('privacy-consent-updated',start);
    };
  },[type,id]);
  if(count===null) return null;
  return <><button type="button" aria-haspopup="dialog" onClick={()=>show(true)} className={styles.ownerReads} title="Čtení od spuštění počítadla · nejvýše jednou za čtenáře denně" aria-label={'Zobrazit zdroje, počet čtení: '+count}>
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
    </svg>{count.toLocaleString('cs-CZ')}
  <span>Zdroje</span></button>{open&&<SourceDialog article={type+':'+id} close={()=>show(false)} update={setCount}/>}</>;
}
