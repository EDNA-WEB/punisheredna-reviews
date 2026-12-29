import {history} from './history';
import {getWeekendBoxOffice} from '@/lib/weekendBoxOffice';
import {prisma} from '@/lib/prisma';
import {tmdbGetBackdropUrl} from '@/lib/tmdb';
import Preview from './Preview';
export const dynamic='force-dynamic';
export const metadata={title:'Box Office · Návrh',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{detail?:string}>}){
 const [week,back,years]=await Promise.all([
 getWeekendBoxOffice().catch(()=>null),
 tmdbGetBackdropUrl(693134,'movie').catch(()=>null),
 Promise.all(['2026','2025','2024',''].map(async year=>{
 const movies=await prisma.movie.findMany({where:{approved:true,contentType:'Film',boxOffice:{gt:0},...(year?{year}:{})},orderBy:{boxOffice:'desc'},take:10,select:{title:true,year:true,slug:true,poster:true,boxOffice:true,budget:true}});
 return movies.map(m=>({name:m.title,image:m.poster,value:Number(m.boxOffice),extra:m.budget?Number(m.budget):null,sub:m.year||'',slug:m.slug}));
 }))]);
 const rows=week?.entries.map(e=>({name:e.title,image:e.poster||e.movie?.poster||null,value:e.grossValue,extra:e.totalLabel,sub:e.weeks===1?'Premiéra':e.weeks?e.weeks+'. týden':'',slug:e.movie?.slug||null}))||[];
 const titles=Array.from(new Set(history.flatMap(h=>h.items.map(m=>m.title))));
 const films=await prisma.movie.findMany({where:{approved:true,contentType:'Film',OR:[{originalTitle:{in:titles}},{title:{in:titles}},{id:{in:week?.entries.flatMap(e=>e.movie?[e.movie.id]:[])||[]}}]},select:{id:true,tmdbId:true,originalTitle:true,title:true,slug:true,poster:true,photos:{take:1,select:{full:true,thumbnail:true}}}});
 const art=await Promise.all(titles.map(async title=>{
  const e=week?.entries.find(a=>a.originalTitle===title);
  const m=films.find(x=>x.id===e?.movie?.id)||films.find(x=>x.originalTitle===title||x.title===title);
  const hero=history.some(h=>h.items[0].title===title);
  const photo=m?.photos[0];
  const back=hero&&m?.tmdbId?await tmdbGetBackdropUrl(m.tmdbId,'movie').catch(()=>null):null;
  return {title,name:m?.title||e?.title||title,image:e?.poster||m?.poster||null,slug:m?.slug||null,back:back||photo?.full||photo?.thumbnail||null};
 }));
 const date=week?.weekendEnd?new Date(week.weekendEnd).toLocaleDateString('cs-CZ',{dateStyle:'long'}):'';
 return <Preview art={art} detail={(await searchParams).detail==="1"} rows={rows} years={years} date={date} back={back}/>;
}
