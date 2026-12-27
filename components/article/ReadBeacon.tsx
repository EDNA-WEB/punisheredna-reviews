'use client';
import { useState, useEffect } from 'react';
import styles from './Reading.module.css';

export default function ReadBeacon({type,id}:{type:'news'|'blog';id:string}) {
  const [count,setCount]=useState<number|null>(null);
  useEffect(()=>{
    let sent=false;
    const controller=new AbortController();
    function record() {
      if(sent || document.visibilityState!=='visible') return;
      sent=true;
      fetch('/api/article-read',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type,id}),signal:controller.signal,cache:'no-store'})
        .then(async r=>{if(r.status===200) {const data=await r.json(); if(Number.isInteger(data.count)) setCount(data.count);}})
        .catch(()=>{});
    }
    const timer=setTimeout(record,0);
    document.addEventListener('visibilitychange',record);
    return ()=>{clearTimeout(timer);controller.abort();document.removeEventListener('visibilitychange',record);};
  },[type,id]);
  if(count===null) return null;
  return <span className={styles.ownerReads} title="Čtení od spuštění počítadla · nejvýše jednou za čtenáře denně" aria-label={'Počet čtení: '+count}>
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
    </svg>{count.toLocaleString('cs-CZ')}
  </span>;
}
