import {catalogBackfill,newFilm} from './catalogPolicy';
import {bulkWrite} from './bulkQuota';
import {usableName} from './seriesLanguage';
import {recordJob} from './jobHealth';
import { prisma } from './prisma';
import { tmdbGetDetails } from './tmdb';
import { slugify } from './slugify';
import { knownSeries } from './trailerSync';

type Hit={id:number; adult:boolean; vote_count:number; name?:string; title?:string; first_air_date?:string; release_date?:string};
type Kind='movie'|'tv';
const day=86400000;
async function list(path:string):Promise<Hit[]>{
  const res=await fetch('https://api.themoviedb.org/3/'+path,{
    headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},signal:AbortSignal.timeout(6000),cache:'no-store'
  });
  if(!res.ok) throw Error('TMDB HTTP '+res.status);
  const data=await res.json();
  if(!Array.isArray(data.results)) throw Error('Missing TMDB list');
  return data.results;
}

export async function add(id:number,kind:Kind,bulk=false){
  if(!catalogBackfill&&(bulk||kind==='tv'))return false;
  const contentType=kind==='movie'?'Film':'Seriál';
  const d=await tmdbGetDetails(id,kind,AbortSignal.timeout(6500));
  if(!catalogBackfill&&!newFilm(d.releaseDate))return false;
  if(kind==='tv'&&!usableName(d.title))return false;
  if(!d.title || d.adult || d.tmdbId!==id || !d.year) return false;
  const names=[d.title,d.originalTitle].filter(Boolean);
  const existing=await prisma.movie.findFirst({where:{contentType,OR:[
    {tmdbId:id},{year:d.year,OR:[{title:{in:names,mode:'insensitive'}},{originalTitle:{in:names,mode:'insensitive'}}]}
  ]},select:{id:true}});
  if(existing) return false;
  const slug=(slugify(d.title)||kind)+'-'+kind+'-'+id;
  const data={
    title:d.title,originalTitle:kind==="tv"?usableName(d.originalTitle)||d.title:d.originalTitle||null,slug,contentType,approved:true,tmdbId:id,
    poster:d.poster,year:d.year,releaseDate:d.releaseDate?new Date(d.releaseDate):null,
    genres:d.genres||null,countries:d.countries||null,cast:d.cast||null,director:d.director||null,
    runtimeMinutes:d.runtimeMinutes||null,screenplay:d.screenplay||null,music:d.music||null,
    cinematography:d.cinematography||null,synopsis:d.synopsis||null,tags:d.tags||null,
    photos:{create:d.photoUrls.map((url:string,order:number)=>({thumbnail:url,full:url,order}))},
  };
  if(bulk){
    if(kind!=='movie'||!d.poster)return false;
    return !!await bulkWrite('movie',async tx=>{
      if(await tx.movie.findFirst({where:{contentType,OR:[
        {tmdbId:id},{year:d.year,OR:[{title:{in:names,mode:'insensitive'}},{originalTitle:{in:names,mode:'insensitive'}}]}
      ]},select:{id:true}}))return 0;
      await tx.movie.create({data:{...data,slug:(slugify(d.title)||'film')+'-'+id,budget:d.budget,boxOffice:d.boxOffice}});
      return 1;
    });
  }
  await prisma.movie.create({data});
  return true;
}

export async function discoverCatalog(){
  const start=Date.now();
  const iso=(offset:number)=>new Date(start+offset*day).toISOString().slice(0,10);
  const hits=new Map<string,{kind:Kind;id:number}>();
  const [movies,shows,hot]=await Promise.all([
    list('discover/movie?include_adult=false&sort_by=popularity.desc&primary_release_date.gte='+iso(-14)+'&primary_release_date.lte='+iso(120)),
    catalogBackfill?list('discover/tv?include_adult=false&sort_by=popularity.desc&vote_count.gte=500&first_air_date.gte='+iso(-120)+'&first_air_date.lte='+iso(120)):[],
    catalogBackfill?list('trending/tv/day'):[]
  ]);
  if(!movies.length && !hot.length) throw Error('Empty catalogue sources');
  for(const [kind,rows] of [['tv',hot.slice(0,10)],['tv',shows],['movie',movies]] as const){
    const ids=rows.filter((h,i)=>!h.adult && Number.isInteger(h.id) &&
      (kind==='movie'||knownSeries(h.vote_count,hot[i]?.id===h.id?i+1:0))).map(h=>h.id);
    const saved=await prisma.movie.findMany({where:{tmdbId:{in:ids},contentType:kind==='tv'?'Seriál':'Film'},select:{tmdbId:true}});
    for(const id of ids) if(!saved.some(v=>v.tmdbId===id)) hits.set(kind+id,{kind,id});
  }
  const queue=Array.from(hits.values());
  let checked=0,added=0,failed=0;
  async function worker(){
    while(checked<queue.length && Date.now()<start+43000){
      const item=queue[checked++];
      try{if(await add(item.id,item.kind)) added++;}
      catch(error){failed++;console.error('[catalog]',item.id,error);}
    }
  }
  await Promise.all([worker(),worker()]);
  if(failed && !added) throw Error('TMDB detail import failed');
  return {checked,added,failed,pending:queue.length-checked};
}

export type Job='catalog'|'cinema';
export async function daily(job:Job,source:'cron'|'fallback'){
  const now=Date.now();
  const today=new Date(now).toISOString().slice(0,10);
  const key='daily:'+job+':'+today;
  const lock=key+':lock';
  const bucket=prisma.rateLimitBucket;
  const done=await bucket.findUnique({where:{key}});
  if(done) return {skipped:true};
  await bucket.deleteMany({where:{key:lock,resetAt:{lt:new Date(now)}}});
  const claim=await bucket.createMany({data:[{key:lock,resetAt:new Date(now+90000)}],skipDuplicates:true});
  if(!claim.count) return {busy:true};
  try{
    if(await bucket.findUnique({where:{key}})) return {skipped:true};
    const result=job==='catalog'?await discoverCatalog():await (await import('./ufdPlan')).updatePremieres();
    const resetAt=new Date(Date.now()+30*day);
    await bucket.createMany({data:[{key,resetAt},{key:'last:'+job+':'+source+':'+today,resetAt}],skipDuplicates:true});
    console.info('[daily]',job,source,result);
    await recordJob(job,'failed' in result&&result.failed?'warning':'ok','Ověřeno: '+result.checked+' · Zbývá: '+result.pending);
    return result;
  }catch(error){await recordJob(job,'error','Import se nezdařil');throw error}finally{await bucket.deleteMany({where:{key:lock}});}
}
