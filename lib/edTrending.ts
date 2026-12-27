import { getWeekendBoxOffice,type WeekendBoxOffice } from '@/lib/weekendBoxOffice';

export type EdTrending = {
  topics: { label: string; href: string }[];
  boxOffice: { title: string; href: string; gross: string | null } | null;
};

export function rankedTopics(weekend:WeekendBoxOffice,now=Date.now()):EdTrending{
 const empty={topics:[],boxOffice:null};
 if(!weekend)return empty;
 const age=now-Date.parse(weekend.weekendEnd);
 const updated=Date.parse(weekend.updatedAt||weekend.weekendEnd);
 if(!Number.isFinite(age)||!Number.isFinite(updated)||age>10*86400000||age< -3*86400000||now-updated>10*86400000)return empty;
 const seen=new Set<string>();
 const topics:EdTrending['topics']=[];
 const ranking=weekend.entries.filter(e=>e.rank>=1&&e.rank<=10&&(e.grossValue||0)>0).sort((a,b)=>a.rank-b.rank);
 for(const entry of ranking){
   const key=entry.movie?.slug||entry.title.trim().toLowerCase();
   if(!key||seen.has(key))continue;
   seen.add(key);
   topics.push({label:entry.title,href:entry.movie?'/movie/'+entry.movie.slug:'/box-office/usa'});
   if(topics.length===6)break;
 }
 const first=ranking[0];
 return {topics,boxOffice:first?{title:first.title,gross:first.grossLabel,href:'/box-office/usa'}:null};
}
export async function loadEdTrending():Promise<EdTrending>{
 return rankedTopics(await getWeekendBoxOffice());
}
