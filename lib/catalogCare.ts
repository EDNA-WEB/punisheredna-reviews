import {catalogBackfill} from './catalogPolicy';
import {usableName} from './seriesLanguage';
import {youtubeVideoId} from './markdown';
import {prisma} from './prisma';
import {recordJob} from './jobHealth';
type Title={id:string;tmdbId:number;contentType:string;poster:string|null;synopsis:string|null;trailerUrl:string|null};
const day=86400000;
async function get(path:string){
 const r=await fetch('https://api.themoviedb.org/3/'+path,{headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},signal:AbortSignal.timeout(4500),cache:'no-store'});
 if(!r.ok)throw Error('TMDB '+r.status);
 return r.json();
}
function date(v:unknown){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;
 const d=new Date(v);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v?d:null;
}
function image(path:unknown){return typeof path==='string'&&/^\/[\w.-]+$/.test(path)?'https://image.tmdb.org/t/p/w780'+path:null}
async function auditTrailer(m:Title){
 if(!m.trailerUrl)return;
 const key=youtubeVideoId(m.trailerUrl);
 if(!key)return;
 try{
  const r=await fetch('https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D'+key,{cache:'no-store',signal:AbortSignal.timeout(2400)});
  if(r.ok)await prisma.$executeRaw`DELETE FROM "KfVideoIssue" WHERE movie=${m.id}`;
  if([401,403,404,410].includes(r.status))await prisma.$executeRaw`INSERT INTO "KfVideoIssue"(movie,url,status) VALUES (${m.id},${m.trailerUrl},${r.status}) ON CONFLICT(movie) DO UPDATE SET url=excluded.url,status=excluded.status`;
 }catch{}
}
async function inspect(m:Title){
 const tv=m.contentType==='Seriál',base=(tv?'tv/':'movie/')+m.tmdbId;
 const [data]=await Promise.all([get(base+'?language=cs-CZ&append_to_response=videos'),auditTrailer(m)]);
 if(data.id!==m.tmdbId||data.adult===true)throw Error('Invalid title');
 const changes:Partial<Pick<Title,'poster'|'synopsis'|'trailerUrl'>>={};
 if(!m.poster&&image(data.poster_path))changes.poster=image(data.poster_path);
 if(!m.synopsis&&data.overview?.trim())changes.synopsis=data.overview.trim();
 if(!m.trailerUrl){
 const trailer=(data.videos?.results||[]).find((v:any)=>v.official&&v.type==='Trailer'&&v.site==='YouTube'&&/^[\w-]{11}$/.test(v.key));
 if(trailer)changes.trailerUrl='https://www.youtube.com/watch?v='+trailer.key;
 }
 let count=0;
 if(Object.keys(changes).length){
 const saved=await prisma.movie.updateMany({where:{id:m.id,approved:true,contentType:m.contentType,tmdbId:m.tmdbId,poster:m.poster,synopsis:m.synopsis,trailerUrl:m.trailerUrl},data:changes});
 count+=saved.count*Object.keys(changes).length;
 }
 if(!tv||!catalogBackfill)return count;
 const seasons=(data.seasons||[]).filter((s:any)=>Number.isInteger(s.season_number)&&s.season_number>0&&s.episode_count>0);
 const old=await prisma.season.findMany({where:{movieId:m.id},select:{id:true,number:true,releaseDate:true,released:true,episodes:{select:{number:true,releaseDate:true}}}});
 const today=Date.now();
 const todo=seasons.filter((s:any)=>{
 const a=old.find(x=>x.number===s.season_number);
 return !a||a.episodes.length<s.episode_count||a.episodes.some(e=>!e.releaseDate)||!a.released||s.season_number===data.next_episode_to_air?.season_number||s.season_number===data.last_episode_to_air?.season_number;
 });
 const active=todo.find((s:any)=>s.season_number===data.next_episode_to_air?.season_number)||todo.at(-1);
 const rest=todo.filter((s:any)=>s!==active);
 const choice=rest.find((s:any)=>!old.some(a=>a.number===s.season_number))||rest[Math.floor(today/day)%rest.length];
 for(const row of [active,choice].filter(Boolean)){
 const number=row.season_number;
 const info=await get(base+'/season/'+number+'?language=cs-CZ');
 if(info.season_number!==number||!Array.isArray(info.episodes))continue;
 const eps=info.episodes.filter((e:any)=>e.season_number===number&&Number.isInteger(e.episode_number)&&e.episode_number>0&&(!e.show_id||e.show_id===m.tmdbId));
 if(!eps.length)continue;
 const air=date(info.air_date)||date(eps[0].air_date);
 const existing=old.find(s=>s.number===number);
 const released=!!air&&+air<=today;
 await prisma.$transaction(async tx=>{
 const match=await tx.movie.findFirst({where:{id:m.id,approved:true,tmdbId:m.tmdbId,contentType:'Seriál'},select:{id:true}});
 if(!match)return;
 const season=await tx.season.upsert({where:{movieId_number:{movieId:m.id,number}},create:{movieId:m.id,number,year:air?.getUTCFullYear().toString(),releaseDate:air,released,episodeCount:eps.length,order:number,synopsis:info.overview||null},update:{},select:{id:true}});
 if(!existing)count++;
 if(air)await tx.season.updateMany({where:{id:season.id,releaseDate:null},data:{releaseDate:air}});
 if(released&&existing?.releaseDate?.getTime()===air?.getTime())await tx.season.updateMany({where:{id:season.id,released:false,releaseDate:air},data:{released:true}});
 await tx.season.updateMany({where:{id:season.id,episodeCount:{lt:eps.length}},data:{episodeCount:eps.length}});
 const created=await tx.episode.createMany({data:eps.map((e:any)=>({seasonId:season.id,number:e.episode_number,order:e.episode_number,title:usableName(e.name)||null,synopsis:usableName(e.overview)||null,releaseDate:date(e.air_date),onlineImage:image(e.still_path)})),skipDuplicates:true});
 count+=created.count;
 for(const e of (existing?.episodes||[]).filter(e=>!e.releaseDate).slice(0,30)){
 const d=date(eps.find((x:any)=>x.episode_number===e.number)?.air_date);
 if(d)count+=(await tx.episode.updateMany({where:{seasonId:season.id,number:e.number,releaseDate:null},data:{releaseDate:d}})).count;
 }
 },{timeout:10000});
 }
 return count;
}
export async function maintainCatalog(){
 const start=Date.now(),slot=Math.floor((start-420000)/1200000);
 const lock=await prisma.rateLimitBucket.createMany({data:[{key:'care:'+slot,count:1,resetAt:new Date(start+3600000)}],skipDuplicates:true});
 if(!lock.count)return;
 try{
 await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "KfCare" (movie text PRIMARY KEY REFERENCES "Movie"(id) ON DELETE CASCADE, checked timestamptz NOT NULL DEFAULT now(), due timestamptz NOT NULL, fixes int NOT NULL, failed boolean NOT NULL)`;
 await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "KfVideoIssue"(movie text PRIMARY KEY REFERENCES "Movie"(id) ON DELETE CASCADE,url text NOT NULL,status int NOT NULL)`;
 let done=0,failed=0,fixes=0;
 async function batch(tv:boolean){
 const type=tv?'Seriál':'Film';
 const queue=await prisma.$queryRaw<(Title&{priority:boolean})[]>`
 SELECT m.id,m."tmdbId",m."contentType",m.poster,m.synopsis,m."trailerUrl",
 (EXISTS(SELECT 1 FROM "WatchlistItem" w WHERE w."movieId"=m.id) OR EXISTS(SELECT 1 FROM "Season" s JOIN "Episode" e ON e."seasonId"=s.id WHERE s."movieId"=m.id AND e."releaseDate" BETWEEN now()-interval '10 days' AND now()+interval '30 days')) AS priority
 FROM "Movie" m LEFT JOIN "KfCare" q ON q.movie=m.id
 WHERE m.approved AND m."contentType"=${type} AND m."tmdbId">0 AND (q.due IS NULL OR q.due<=now())
 AND NOT EXISTS(SELECT 1 FROM "Movie" d WHERE d.approved AND d."tmdbId"=m."tmdbId" AND d."contentType"=m."contentType" AND d.id<>m.id)
 ORDER BY (CASE WHEN ${slot%3===0} THEN false ELSE (EXISTS(SELECT 1 FROM "WatchlistItem" l WHERE l."movieId"=m.id)) END) DESC,q.checked NULLS FIRST,priority DESC,m."tmdbPopularity" DESC NULLS LAST,m."createdAt" DESC LIMIT 16`;
 for(const m of queue){
 if(Date.now()-start>27000)break;
 let n=0,error=false;
 try{n=await inspect(m);done++;fixes+=n}catch{failed++;error=true}
 const due=new Date(Date.now()+day*(error?1:tv?m.priority?1:4:14));
 await prisma.$executeRaw`INSERT INTO "KfCare"(movie,due,fixes,failed) VALUES (${m.id},${due},${n},${error})
 ON CONFLICT(movie) DO UPDATE SET checked=now(),due=excluded.due,fixes=excluded.fixes,failed=excluded.failed`;
 }
 }
 async function portraits(){
  const q=await prisma.$queryRaw<{id:string;tmdbId:number}[]>`SELECT p.id,p."tmdbId" FROM "Person" p WHERE p.approved AND p."tmdbId">0 AND coalesce(p.photo,'')='' AND NOT EXISTS(SELECT 1 FROM "RateLimitBucket" b WHERE b.key='portrait:'||p.id AND b."resetAt">now()) ORDER BY p.id LIMIT 5`;
  for(const person of q){
   if(Date.now()-start>27000)break;
   const key='portrait:'+person.id,resetAt=new Date(Date.now()+day*14);
   try{
    const info=await get('person/'+person.tmdbId);
    const photo=info.id===person.tmdbId&&!info.adult?image(info.profile_path):null;
    if(photo)fixes+=(await prisma.person.updateMany({where:{id:person.id,approved:true,tmdbId:person.tmdbId,OR:[{photo:null},{photo:''}]},data:{photo}})).count;
    await prisma.rateLimitBucket.upsert({where:{key},create:{key,resetAt},update:{resetAt}});
    done++;
   }catch{failed++}
  }
 }
 await Promise.all([batch(true),batch(false),portraits()]);
 await recordJob('care',failed?done?'warning':'error':'ok','Ověřeno '+done+' · Doplněno '+fixes+' · Chyby '+failed);
 }catch(e){console.error('[catalog-care]',e);await recordJob('care','error','Kontrola katalogu selhala')}
}
