'use client';
import {useState} from 'react';
import Link from 'next/link';
import s from './Magazine.module.css';

type Items={href:string;title:string}[];
export default function MostRead({en,day,week,month}:{en:boolean;day:Items;week:Items;month:Items}){
  const [period,setPeriod]=useState(week.length?1:2);
  const items=[day,week,month][period];
  const labels=en?['24 hours','7 days','30 days']:['24 hodin','7 dní','30 dní'];
  return <section>
    <div className={s.readHeader}>
      <h2 className={s.heading}>{en?'Most read':'Nejčtenější'}</h2>
      <div role="group" aria-label={en?'Time period':'Období'} className={s.periods}>
        {labels.map((label,i)=><button type="button" key={label} aria-pressed={i===period}
          onClick={()=>setPeriod(i)}>{label}</button>)}
      </div>
    </div>
    <div aria-live="polite" aria-atomic="true">
      {items.length?items.map((item,i)=><Link className={s.popular} href={item.href} key={item.href} prefetch={false}>
        <span>0{i+1}</span>{item.title}
      </Link>):<p className={s.noReads}>{en?'No reads in this period yet.':'V tomto období zatím nejsou žádná čtení.'}</p>}
    </div>
  </section>;
}
