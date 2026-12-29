import {unstable_cache} from 'next/cache';
import {prisma} from './prisma';
import {dayStart,type ShowEntry} from './episodeFeed';

const day=86400000;
async function get(path:string){
 const response=await fetch('https://api.themoviedb.org/3/'+path,{headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},signal:AbortSignal.timeout(3200),cache:'no-store'});
 if(!response.ok)throw Error('TMDB '+response.status);
 return response.json();
}
const feeds=unstable_cache(async(start:string,end:string)=>{
 const data=await get('discover/tv?language=en-US&air_date.gte='+start+'&air_date.lte='+end+'&include_adult=false&sort_by=popularity.desc&without_genres=10763,10767,10766,10764&vote_count.gte=100');
 const titles=(data.results||[]).filter((m:any)=>Number.isInteger(m.id)&&m.poster_path&&!m.adult).slice(0,12);
 const entries=await Promise.all(titles.map(async (m:any)=>{
 try{
 const info=await get('tv/'+m.id+'?language=cs-CZ');
 if(info.id!==m.id||info.adult||info.genres?.some((g:any)=>[10763,10767,10766,10764].includes(g.id)))return [];
 return [info.next_episode_to_air,info.last_episode_to_air].filter(e=>e&&e.air_date>=start&&e.air_date<=end&&e.episode_number>0&&e.season_number>0&&(!e.show_id||e.show_id===m.id)).map(e=>({
 tmdbId:m.id,title:/[a-zA-Z]/.test(info.name||"")?info.name:m.name,originalTitle:m.name,air:e.air_date as string,sn:Number(e.season_number),ep:Number(e.episode_number),poster:'https://image.tmdb.org/t/p/w185'+m.poster_path
 }));
 }catch{return []}
 }));
 return entries.flat();
},['kf-episode-air-dates-v2'],{revalidate:10800});
export async function windowEpisodes(past:boolean):Promise<ShowEntry[]>{
 const date=(n:number)=>new Date(+dayStart()+day*n).toISOString().slice(0,10);
 const results=await feeds(date(past?-7:0),date(past?-1:30));
 const movies=await prisma.movie.findMany({where:{contentType:'Seriál',tmdbId:{in:results.map(r=>r.tmdbId)}},select:{approved:true,tmdbId:true,slug:true,title:true,seasons:{select:{number:true,episodes:{select:{number:true}}}}}});
 return results.flatMap(r=>{
 const local=movies.find(m=>m.tmdbId===r.tmdbId);
 if(local&&!local.approved)return [];
 const linked=local?.seasons.some(s=>s.number===r.sn&&s.episodes.some(e=>e.number===r.ep));
 return [{...r,slug:local?.slug||'tmdb-'+r.tmdbId,external:!local,profile:!!local&&!linked,title:local?.title||r.title,air:new Date(r.air+'T00:00:00Z'),episodes:0,seen:0}];
 });
}
