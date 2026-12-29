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
 const date=week?.weekendEnd?new Date(week.weekendEnd).toLocaleDateString('cs-CZ',{dateStyle:'long'}):'';
 return <Preview detail={(await searchParams).detail==="1"} rows={rows} years={years} date={date} back={back}/>;
}
