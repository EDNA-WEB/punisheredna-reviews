import {editions} from '@/lib/englishNews';
import {prisma} from '@/lib/prisma';
import {movieVisibleFilter} from '@/lib/publishedFilter';
import {notFound} from 'next/navigation';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {isActiveMember} from '@/lib/membership';
import s from './edition.module.css';
export const labels:Record<string,string>={home:'Trending movies',news:'Latest news',movies:'Movies',tv:'TV shows',cinema:'Coming to Czech cinemas',people:'Actors & filmmakers',trailers:'Latest trailers','box-office':'Worldwide box office'};
export default async function Browse({section,page,q=''}:{section:string;page?:string;q?:string}){
 if(!Object.hasOwn(labels,section))notFound();
 const user=(await getServerSession(authOptions))?.user as any;
 const member=user?.role==='ADMIN'||await isActiveMember(user?.id);
 const num=Math.min(2000,Math.max(1,Math.floor(Number(page)||1)));
 const home=section==='home',size=home?12:24,skip=(num-1)*size,take=size+1;
 const visible={approved:true,...movieVisibleFilter(member)};
 const title=labels[section];
 const pages=(more:boolean)=><div className={s.pager}>{num>1?<a href={'?page='+(num-1)+'&q='+encodeURIComponent(q)}>← Previous</a>:<span/>}{more&&<a href={'?page='+(num+1)+'&q='+encodeURIComponent(q)}>Next →</a>}</div>;
 const term={contains:q.trim().slice(0,100),mode:'insensitive' as const};
 const search=<form><input type="search" name="q" defaultValue={q} aria-label="Search" placeholder={section==='people'?'Actor or filmmaker':'Search by original or Czech title'}/><button>Search</button></form>;
 if(section==='people'){
 const people=await prisma.person.findMany({where:{approved:true,name:term},select:{name:true,slug:true,photo:true},take,skip,orderBy:[{name:'asc'},{id:'asc'}]});
 return <><h1>{title}</h1>{search}<div className={s.grid}>{people.slice(0,size).map(p=><a key={p.slug} href={'/en/person/'+p.slug}>{p.photo?<img loading="lazy" src={p.photo} alt=""/>:<div className={s.poster}/>}<b>{p.name}</b></a>)}</div>{pages(people.length>size)}</>
 }
 if(section==='trailers'){
 const videos=await prisma.movieVideo.findMany({where:{category:'trailer',movie:visible},select:{id:true,previewImage:true,url:true,movie:{select:{title:true,originalTitle:true,slug:true}}},orderBy:[{createdAt:'desc'},{id:'desc'}],take,skip});
 return <><h1>{title}</h1><div className={s.stories}>{videos.slice(0,size).map(v=><div key={v.id}><a href={/^https:\/\//i.test(v.url)?v.url:'/en/movie/'+v.movie.slug}>{v.previewImage&&<img src={v.previewImage} alt="" loading="lazy"/>}▶ Watch trailer</a><h3><a href={'/en/movie/'+v.movie.slug}>{v.movie.originalTitle||v.movie.title}</a></h3></div>)}</div>{pages(videos.length>size)}</>
 }
 const rows=home||section==='news'?await editions('','',home?4:take,skip,member):[];
 const lead=home?rows.shift():undefined;
 const stories=<>{lead&&<a className={s.hero} href={'/en/news/'+lead.en.slug}>{lead.cover&&<img src={lead.cover} alt=""/>}<div><small>FEATURED　/　{lead.author}</small><h1>{lead.en.title}</h1><p>{lead.en.summary}</p></div></a>}
 {!!rows.length&&<div className={s.stories}>{rows.slice(0,size).map(n=><a key={n.id} href={'/en/news/'+n.en.slug}>{n.cover&&<img src={n.cover} loading="lazy" alt=""/>}<h3>{n.en.title}</h3><small>{n.author} · {n.date.toLocaleDateString('en-GB')}</small></a>)}</div>}</>;
 if(section==='news')return <><h1>{title}</h1>{stories}{!rows.length&&<p>No English stories here yet. <a href="/en/movies">Explore movies →</a></p>}{pages(rows.length>size)}</>;
 const box=section==='box-office',cinema=section==='cinema';
 if(box&&!member)return <><h1>{title}</h1><p>Golden Ticket access required. <a href="/login?callbackUrl=/en/box-office">Sign in →</a></p></>;
 const movies=await prisma.movie.findMany({where:{...visible,contentType:section==='tv'?'Seriál':'Film',...(cinema?{releaseDate:{gte:new Date()}}:box?{boxOffice:{gt:0}}:{}),...(q?{OR:[{title:term},{originalTitle:term}]}:{})},orderBy:[cinema?{releaseDate:'asc'}:box?{boxOffice:'desc'}:{tmdbPopularity:{sort:'desc',nulls:'last'}},{id:'asc'}],select:{title:true,originalTitle:true,slug:true,poster:true,year:true,releaseDate:true,boxOffice:true},take,skip});
 return <>{stories}{lead?<h2>{title}</h2>:<h1>{title}</h1>}{!home&&search}
 {!movies.length&&<p>No matching titles found.</p>}
 <div className={s.grid}>{movies.slice(0,size).map(m=><a key={m.slug} href={'/en/movie/'+m.slug}>{m.poster?<img src={m.poster} alt="" loading="lazy"/>:<div className={s.poster}/>}<h3>{m.originalTitle||m.title}</h3><small>{cinema?m.releaseDate?.toLocaleDateString('en-GB'):box?'$'+m.boxOffice?.toLocaleString('en-US'):m.year}</small></a>)}</div>
 {home?<a className={s.action} href="/en/movies">Browse all movies →</a>:pages(movies.length>size)}</>
}
