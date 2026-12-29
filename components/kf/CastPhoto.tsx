'use client';
import {useState} from 'react';
export default function CastPhoto({name,photo,backup}:{name:string;photo:string|null;backup?:string|null}){
 const [step,set]=useState(0);
 const src=step===0?photo:step===1?backup:null;
 return src?<img key={src} alt="" src={src} loading="lazy" onError={()=>set(step+1)}
 ref={img=>{if(img?.complete&&!img.naturalWidth)set(step+1)}}/>:<span aria-hidden="true">{name.split(/\s+/).slice(0,2).map(s=>s[0]).join('')}</span>;
}
