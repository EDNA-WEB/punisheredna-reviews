import {boxHistory} from '@/lib/boxHistory';
import {getWeekendBoxOffice} from '@/lib/weekendBoxOffice';
import {prisma} from '@/lib/prisma';
import {tmdbGetBackdropUrl} from '@/lib/tmdb';
import Preview from './Preview';
export default async function BoxOffice({en=false,tab,detail}:{en?:boolean;tab?:string;detail?:string}){
 const y=new Date().getFullYear();
 const [week,back,years,history]=await Promise.all([
 getWeekendBoxOffice().catch(()=>null),
 tmdbGetBackdropUrl(693134,'movie').catch(()=>null),
 Promise.all([String(y),String(y-1),String(y-2),''].map(async year=>{
 const movies=await prisma.movie.findMany({where:{approved:true,contentType:'Film',boxOffice:{gt:0},...(year?{year}:{})},orderBy:{boxOffice:'desc'},take:30,select:{title:true,originalTitle:true,year:true,slug:true,poster:true,boxOffice:true,budget:true}});
 return movies.map(m=>({name:en&&m.originalTitle||m.title,image:m.poster,value:Number(m.boxOffice),extra:m.budget?Number(m.budget):null,sub:m.year||'',slug:m.slug}));
 })),boxHistory()]);
 const rows=week?.entries.map(e=>({name:e.title,image:e.poster||e.movie?.poster||null,value:e.grossValue,extra:e.totalLabel,sub:e.weeks===1?'Premiéra':e.weeks?e.weeks+'. týden':'',slug:e.movie?.slug||null}))||[];
 const titles=Array.from(new Set(history.flatMap(h=>h.items.map(m=>m.title))));
 const films=await prisma.movie.findMany({where:{approved:true,contentType:'Film',OR:[{originalTitle:{in:titles}},{title:{in:titles}},{id:{in:week?.entries.flatMap(e=>e.movie?[e.movie.id]:[])||[]}}]},select:{id:true,tmdbId:true,originalTitle:true,title:true,slug:true,poster:true,photos:{take:1,select:{full:true,thumbnail:true}}}});
 const art=await Promise.all(titles.map(async title=>{
  const e=week?.entries.find(a=>a.originalTitle===title);
  const m=films.find(x=>x.id===e?.movie?.id)||films.find(x=>x.originalTitle===title||x.title===title);
  const hero=history.slice(0,8).some(h=>h.items[0].title===title);
  const photo=m?.photos[0];
  const back=hero&&m?.tmdbId?await tmdbGetBackdropUrl(m.tmdbId,'movie').catch(()=>null):null;
  return {title,name:en?title:m?.title||e?.title||title,image:e?.poster||m?.poster||null,slug:m?.slug||null,back:back||photo?.full||photo?.thumbnail||null};
 }));
 const date=week?.weekendEnd?new Date(week.weekendEnd).toLocaleDateString('cs-CZ',{dateStyle:'long'}):'';
 return <Preview art={art} en={en} currentYear={y} history={history} initialTab={detail==="1"?3:tab==="rok"?1:tab==="vse"?2:tab==="compare"?4:0} rows={rows} years={years} date={date} back={back}/>;
}
