import {editions} from '@/lib/englishNews';
import {prisma} from '@/lib/prisma';

import {notFound} from 'next/navigation';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {isActiveMember} from '@/lib/membership';
import s from './edition.module.css';
export const labels:Record<string,string>={discussions:'Discussions',verify:'Check your email',reset:'Password reset',streaming:'Streaming',rankings:'Rankings',compare:'Compare films',login:'Sign in',register:'Register',news:'Latest news',movies:'Movies',tv:'TV shows',cinema:'Coming to Czech cinemas',people:'Actors & filmmakers',trailers:'Latest trailers','box-office':'Worldwide box office'};
export default async function Browse({section,page,q=''}:{section:string;page?:string;q?:string}){
 if(!Object.hasOwn(labels,section))notFound();
 const user=(await getServerSession(authOptions))?.user as any;
 const member=user?.role==='ADMIN'||await isActiveMember(user?.id);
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
 if(section==='news'){
 const rows=await editions('','',take,skip,member);
 return <div className="kf kf-nw"><div className="kf-w"><div className="kf-ph kf-nw-ph"><h1>{title}</h1></div>
 {!rows.length&&<p className="kf-empty">No English stories here yet. <a href="/en/movies">Explore movies →</a></p>}
 {!!rows.length&&<div className="kf-nw-top">{rows.slice(0,3).map((n,i)=><a key={n.id} className={'kf-nw-card '+(!i?'big':'')} href={'/en/news/'+n.en.slug}>{n.cover&&<img src={n.cover} alt=""/>}<div><span className="kf-tag">News</span><h2>{n.en.title}</h2>{!i&&<p>{n.en.summary}</p>}<small>{n.author} · {n.date.toLocaleDateString('en-GB')}</small></div></a>)}</div>}
 {rows.length>3&&<section className="kf-nw-old"><div className="kf-sh"><h2>More stories</h2></div>{rows.slice(3,size).map(n=><a key={n.id} className="kf-nw-row" href={'/en/news/'+n.en.slug}><span className="d"><b>{n.date.getUTCDate()}</b>{n.date.toLocaleDateString('en-GB',{month:'short'})}</span><div className="t"><h3>{n.en.title}</h3><p>{n.en.summary}</p></div>{n.cover&&<img src={n.cover} loading="lazy" alt=""/>}</a>)}</section>}
 {pages(rows.length>size)}</div></div>
 }
 notFound();
}
