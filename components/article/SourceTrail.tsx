'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {parseConsentCookie} from '@/lib/privacyDefaults';
import {advance,type Trail,section} from '@/lib/audienceSource';

const key='kf-attribution-v1';
let current:Trail|null=null,previous='',lastUrl='';
export function allowed(){
 return parseConsentCookie(document.cookie.match(/(?:^|; )privacy_consent=([^;]*)/)?.[1])?.analytics===true&&!/(?:^|; )kf_no_track=1(?:;|$)/.test(document.cookie);
}
type Visitor={id:string;first:number;last:number;returning:boolean};
let fallback:Visitor|undefined;
export function visitor(){
 const now=Date.now();
 let v:Visitor|undefined;
 try{v=JSON.parse(localStorage.getItem('kf-reader-v1')||'null')}catch{v=fallback}
 if(!v||!v.id||!Number.isFinite(v.last)||now-v.last>90*86400000)v={id:crypto.randomUUID(),first:now,last:now,returning:false};
 if(now-v.last>=1800000)v.returning=true;
 v.last=now;
 fallback=v;
 try{localStorage.setItem('kf-reader-v1',JSON.stringify(v))}catch{}
 return {browserId:v.id,returning:v.returning};
}
export function capture(){
 if(!allowed()){
   current=null;previous='';lastUrl='';
   fallback=undefined;try{localStorage.removeItem('kf-reader-v1');sessionStorage.removeItem(key)}catch{}
   return;
 }
 visitor();
 if(current&&lastUrl===location.href)return current;
 let old=current;
 try{old=old||JSON.parse(sessionStorage.getItem(key)||'null')}catch{}
 current=advance(location.href,previous?'':document.referrer,old,previous,Date.now());
 previous=section(location.pathname);lastUrl=location.href;
 try{sessionStorage.setItem(key,JSON.stringify(current))}catch{}
 return current;
}
export default function SourceTrail(){
 const path=usePathname();
 useEffect(()=>{
   capture();
   const timer=setInterval(()=>{if(allowed()&&!document.hidden)visitor()},60000);
   window.addEventListener('privacy-consent-updated',capture);
   return ()=>{clearInterval(timer);window.removeEventListener('privacy-consent-updated',capture)};
 },[path]);
 return null;
}
