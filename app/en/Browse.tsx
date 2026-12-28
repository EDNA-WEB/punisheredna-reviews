import {prisma} from '@/lib/prisma';

import {notFound} from 'next/navigation';
import s from './edition.module.css';
export const labels:Record<string,string>={watchlist:'Watchlist',notes:'Notes',discussions:'Discussions',verify:'Check your email',reset:'Password reset',streaming:'Streaming',rankings:'Rankings',compare:'Compare films',login:'Sign in',register:'Register',news:'Latest news',movies:'Movies',tv:'TV shows',cinema:'Coming to Czech cinemas',people:'Actors & filmmakers',trailers:'Latest trailers','box-office':'Worldwide box office'};
export default async function Browse({section,page,q=''}:{section:string;page?:string;q?:string}){
 if(!Object.hasOwn(labels,section))notFound();
 const num=Math.min(2000,Math.max(1,Math.floor(Number(page)||1)));
 const size=section==='news'?12:24,skip=(num-1)*size,take=size+1;

 const title=labels[section];
 const pages=(more:boolean)=><div className={s.pager}>{num>1?<a href={'?page='+(num-1)+'&q='+encodeURIComponent(q)}>← Previous</a>:<span/>}{more&&<a href={'?page='+(num+1)+'&q='+encodeURIComponent(q)}>Next →</a>}</div>;
 const term={contains:q.trim().slice(0,100),mode:'insensitive' as const};
 const search=<form className={s.search}><input type="search" name="q" defaultValue={q} aria-label="Search" placeholder={section==='people'?'Actor or filmmaker':'Search by original or Czech title'}/><button>Search</button></form>;
 if(section==='people'){
 const people=await prisma.person.findMany({where:{approved:true,name:term},select:{name:true,slug:true,photo:true},take,skip,orderBy:[{name:'asc'},{id:'asc'}]});
 return <><h1>{title}</h1>{search}<div className={s.grid}>{people.slice(0,size).map(p=><a key={p.slug} href={'/en/person/'+p.slug}>{p.photo?<img loading="lazy" src={p.photo} alt=""/>:<div className={s.poster}/>}<b>{p.name}</b></a>)}</div>{pages(people.length>size)}</>
 }
 notFound();
}
