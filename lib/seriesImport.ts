import {catalogBackfill} from './catalogPolicy';
import {add} from './dailyCatalog';
import {bulkWrite,progress,setupQuota} from './bulkQuota';
import {prisma} from './prisma';
import {slugify} from './slugify';
import {recordJob} from './jobHealth';
import {episodeName,localTitle,usableName} from './seriesLanguage';
const day=86400000;
const type='Seriál';
type Candidate={id:number;name:string;original_name:string;original_language:string;first_air_date:string;poster_path:string;overview:string;adult:boolean;vote_count:number;vote_average:number;popularity:number;genre_ids:number[];backdrop_path:string};
const photo=(path:unknown,size='w780')=>typeof path==='string'&&/^\/[\w.-]+$/.test(path)?'https://image.tmdb.org/t/p/'+size+path:null;
function date(v:unknown){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;
 const d=new Date(v);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v?d:null;
}
async function tmdb(path:string,lang='en-US'){
 const r=await fetch('https://api.themoviedb.org/3/'+path+(path.includes('?')?'&':'?')+'language='+lang,{headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},signal:AbortSignal.timeout(4800),cache:'no-store'});
 if(!r.ok)throw Error('TMDB '+r.status);
 return r.json();
}
async function tables(){
 await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "KfTvQueue" (tmdb int PRIMARY KEY, priority int NOT NULL, cursor_no int NOT NULL DEFAULT 0, due timestamptz NOT NULL DEFAULT now(), completed boolean DEFAULT false, error text)`;
 await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "KfTvState" (id int PRIMARY KEY, step int DEFAULT 0, until_at timestamptz, last_day text)`;
 await prisma.$executeRaw`INSERT INTO "KfTvState"(id) VALUES(1),(2) ON CONFLICT DO NOTHING`;
}
function source(step:number){
 const iso=(v:Date)=>v.toISOString().slice(0,10);
 const now=new Date(),start=new Date();start.setUTCFullYear(now.getUTCFullYear()-3);
 const base='discover/tv?include_adult=false&without_genres=10763,10766,10767,10764&';
 if(step<15)return base+'sort_by=vote_count.desc&vote_count.gte=500&page='+(step+1);
 if(step<25)return base+'sort_by=vote_average.desc&vote_count.gte=1000&page='+(step-14);
 if(step<40)return base+'sort_by=popularity.desc&with_status=0&vote_count.gte=100&page='+(step-24);
 if(step<60)return base+'sort_by=popularity.desc&vote_count.gte=30&first_air_date.gte='+iso(start)+'&first_air_date.lte='+iso(now)+'&page='+(step-39);
 return base+'sort_by=vote_count.desc&vote_count.gte=50&page='+(step-44);
}
async function seed(path:string){
 const [en,cs]=await Promise.all([tmdb(path),tmdb(path,'cs-CZ')]);
 if(!Array.isArray(en.results)||!Array.isArray(cs.results))throw Error('Invalid TMDB list');
 const candidates=(en.results as Candidate[]).filter(m=>!m.adult&&m.poster_path&&date(m.first_air_date)&&m.id>0&&m.name);
 if(!candidates.length)return 0;
 const names=candidates.flatMap(m=>[m.original_name,m.name,cs.results.find((x:Candidate)=>x.id===m.id)?.name]).filter(Boolean);
 const old=await prisma.movie.findMany({where:{contentType:type,OR:[{tmdbId:{in:candidates.map(m=>m.id)}},{title:{in:names,mode:'insensitive'}},{originalTitle:{in:names,mode:'insensitive'}}]},select:{tmdbId:true,year:true,title:true,originalTitle:true}});

 const data=candidates.flatMap((m,i)=>{
 const localized=cs.results.find((v:Candidate)=>v.id===m.id);
 const title=localTitle(localized?.name,m.name,m.original_name,m.original_language);
 if(!title)return [];
 const year=m.first_air_date.slice(0,4);
 const alias=[title,m.name,m.original_name].filter(Boolean).map(n=>n.toLowerCase());
 const same=old.some(x=>x.tmdbId===m.id);
 if(!same&&old.some(x=>x.year===year&&[x.title,x.originalTitle].some(t=>t&&alias.includes(t.toLowerCase()))))return [];

 if(same)return [];
 return [{title,originalTitle:usableName(m.name)||title,slug:(slugify(title)||'serial')+'-tv-'+m.id,tmdbId:m.id,approved:true,contentType:type,year,
 releaseDate:date(m.first_air_date),poster:photo(m.poster_path),synopsis:usableName(localized?.overview)||usableName(m.overview)||null,tmdbVoteCount:m.vote_count,tmdbVoteAverage:m.vote_average,tmdbPopularity:m.popularity}];
 });
 if(!data.length)return 0;
 return bulkWrite('tv',async(tx,room)=>{
  const present=await tx.movie.findMany({where:{contentType:type,tmdbId:{in:data.map(m=>m.tmdbId)}},select:{tmdbId:true}});
  const batch=data.filter(m=>!present.some(x=>x.tmdbId===m.tmdbId)).slice(0,room);
  if(!batch.length)return 0;
  return (await tx.movie.createMany({data:batch,skipDuplicates:true})).count;
 });
}
type Work={tmdb:number;cursor_no:number;priority:number};
async function fillSeason(movieId:string,id:number,n:number){
 const path='tv/'+id+'/season/'+n;
 const [cs,en]=await Promise.all([tmdb(path,'cs-CZ'),tmdb(path)]);
 if(cs.season_number!==n||en.season_number!==n||!Array.isArray(en.episodes))throw Error('Invalid season');
 const entries=en.episodes.filter((e:any)=>e.season_number===n&&Number.isInteger(e.episode_number)&&e.episode_number>0&&(!e.show_id||e.show_id===id)).map((e:any)=>{
 const translated=cs.episodes?.find((x:any)=>x.id===e.id);
 return {number:e.episode_number as number,title:episodeName(translated?.name,e.name,e.episode_number),synopsis:usableName(translated?.overview)||usableName(e.overview)||null,releaseDate:date(e.air_date),onlineImage:photo(e.still_path),order:e.episode_number as number};
 });
 if(!entries.length)throw Error('Missing episode data');
 const air=date(en.air_date)||entries[0].releaseDate;
 const season=await prisma.season.upsert({where:{movieId_number:{movieId,number:n}},create:{movieId,number:n,order:n,episodeCount:entries.length,releaseDate:air,released:!!air&&+air<=Date.now(),year:air?.getUTCFullYear().toString(),synopsis:usableName(cs.overview)||usableName(en.overview)||null},update:{},select:{id:true,episodeCount:true}});
 const added=await prisma.episode.createMany({data:entries.map((e:any)=>({...e,seasonId:season.id})),skipDuplicates:true});
 if(added.count<entries.length){
 const existing=await prisma.episode.findMany({where:{seasonId:season.id},select:{number:true,title:true}});
 const safe=entries.map((e:any)=>{const prev=existing.find(x=>x.number===e.number)?.title;return {...e,replace:!usableName(prev)||/^(epizoda|episode|díl)\s*\d+$/i.test(prev||''),prev}});
 await prisma.$executeRaw`UPDATE "Episode" e SET title=CASE WHEN x.replace AND e.title IS NOT DISTINCT FROM x.prev THEN x.title ELSE e.title END,
 "releaseDate"=coalesce(e."releaseDate",x."releaseDate"),"onlineImage"=coalesce(nullif(e."onlineImage",''),x."onlineImage"),synopsis=coalesce(nullif(e.synopsis,''),x.synopsis)
 FROM jsonb_to_recordset(${JSON.stringify(safe)}::jsonb) AS x(number int,title text,prev text,replace boolean,"releaseDate" timestamp,"onlineImage" text,synopsis text)
 WHERE e."seasonId"=${season.id} AND e.number=x.number AND (x.replace OR e."releaseDate" IS NULL OR e."onlineImage" IS NULL OR e.synopsis IS NULL)`;
 }
 if(season.episodeCount<entries.length)await prisma.season.update({where:{id:season.id},data:{episodeCount:entries.length}});
 return added.count;
}
async function processTitle(w:Work,deadline:number){
 const matches=await prisma.movie.findMany({where:{tmdbId:w.tmdb,contentType:type,approved:true},take:2,select:{id:true,title:true,originalTitle:true,genres:true,cast:true,runtimeMinutes:true,countries:true,poster:true,synopsis:true,photos:{where:{seasonId:null,episodeId:null},take:1,select:{id:true}}}});
 if(matches.length!==1)throw Error('Ambiguous or hidden profile');
 const m=matches[0];
 const d=await tmdb('tv/'+w.tmdb+'?append_to_response=aggregate_credits,translations,images&include_image_language=null');
 if(d.id!==w.tmdb||d.adult||!Array.isArray(d.seasons))throw Error('Invalid TV details');
 if(!w.cursor_no){
 const cs=d.translations?.translations?.find((x:any)=>x.iso_639_1==='cs')?.data;
 const names=(list:any[])=>list?.map(a=>usableName(a.name)).filter(Boolean).join(', ')||undefined;
 const backdrop=photo(d.backdrop_path,'w1280');
 await prisma.movie.updateMany({where:{id:m.id,approved:true,tmdbId:w.tmdb,title:m.title,cast:m.cast,genres:m.genres,synopsis:m.synopsis,poster:m.poster},data:{
 title:usableName(m.title)||localTitle(cs?.name,d.name)||undefined,originalTitle:usableName(m.originalTitle)||usableName(d.name)||undefined,
 genres:m.genres||names(d.genres),countries:m.countries||names(d.production_countries),cast:m.cast||names(d.aggregate_credits?.cast?.slice(0,12)),
 poster:m.poster||photo(d.poster_path),synopsis:m.synopsis||usableName(cs?.overview)||usableName(d.overview)||null,runtimeMinutes:m.runtimeMinutes||d.episode_run_time?.[0]||undefined,tmdbVoteAverage:d.vote_average,tmdbVoteCount:d.vote_count,tmdbPopularity:d.popularity}});
 if(!m.photos.length){
 const photos=[...new Set<string>([backdrop,...(d.images?.backdrops||[]).slice(0,8).map((b:any)=>photo(b.file_path,'w1280'))].filter(Boolean))];
 if(photos.length)await prisma.moviePhoto.createMany({data:photos.map((full,order)=>({movieId:m.id,thumbnail:full.replace('/w1280/','/w500/'),full,order}))});
 }
 }
 const pending=d.seasons.filter((s:any)=>s.season_number>w.cursor_no&&s.episode_count>0).sort((a:any,b:any)=>a.season_number-b.season_number);
 let cursor=w.cursor_no,count=0;
 for(const s of pending.slice(0,3)){
 if(Date.now()>deadline)break;
 count+=await fillSeason(m.id,w.tmdb,s.season_number);
 cursor=s.season_number;
 }
 const complete=!pending.some((s:any)=>s.season_number>cursor);
 const due=new Date(Date.now()+(complete?(d.in_production?day:30*day):0));
 await prisma.$executeRaw`UPDATE "KfTvQueue" SET cursor_no=${complete?0:cursor},due=${due},completed=${complete},error=null WHERE tmdb=${w.tmdb}`;
 return count;
}
async function movies(start:number){
 const {left}=await progress('movie');
 if(!left)return;
 const [state]=await prisma.$queryRaw<{step:number,last_day:string|null}[]>`SELECT step,last_day FROM "KfTvState" WHERE id=2`;
 let year=Number(state.last_day)||0;
 let page=state.step||1,added=0;
 const cutoff=new Date(start-90*day).toISOString().slice(0,10);
 for(let i=0;i<12&&added<Math.min(left,16)&&Date.now()-start<22500;i++){
  const result=await tmdb('discover/movie?include_adult=false&sort_by=vote_count.desc&primary_release_date.lte='+cutoff+(year?'&primary_release_year='+year+'&vote_count.gte=20':'')+'&page='+page);
  if(!Array.isArray(result.results))throw Error('Invalid film list');
  const ids:number[]=result.results.filter((m:any)=>!m.adult&&m.poster_path&&m.id>0&&date(m.release_date)).map((m:any)=>m.id);
  const saved=await prisma.movie.findMany({where:{contentType:'Film',tmdbId:{in:ids}},select:{tmdbId:true}});
  let exhausted=true;
  for(const id of ids){
   if(saved.some(r=>r.tmdbId===id))continue;
   if(added>=Math.min(left,16)||Date.now()-start>=22500){exhausted=false;break}
   try{if(await add(id,'movie',true))added++}catch(e){console.error('[catalog movie]',id,e);if(String(e).includes("429"))throw e}
  }
  if(!exhausted)break;
  if(page>=Math.min(500,result.total_pages||1)){
   year=!year?Number(cutoff.slice(0,4)):year<=1920?0:year-1;
   page=1;
  }else page++;
  await prisma.$executeRaw`UPDATE "KfTvState" SET step=${page},last_day=${String(year)} WHERE id=2`;
 }
}

export async function growSeries(){
 const start=Date.now();
 if(!catalogBackfill||process.env.VERCEL_ENV!=='production'||process.env.KF_SERIES_IMPORT==='paused')return;
 try{
 await tables();
 const state=await prisma.$queryRaw<{step:number;last_day:string|null}[]>`UPDATE "KfTvState" SET until_at=now()+interval '60 seconds' WHERE id=1 AND (until_at IS NULL OR until_at<now()) RETURNING step,last_day`;
 if(!state.length)return;
 await setupQuota();
 // Account for the previous uncapped importer on the day of migration only.
 await prisma.$executeRaw`INSERT INTO "KfBulkDay"(stamp,kind,used)
 SELECT (now() AT TIME ZONE 'Europe/Prague')::date,'tv',least(50,count(*))::int
 FROM "Movie" WHERE "contentType"='Seriál' AND slug LIKE '%-tv-%'
 AND "createdAt">=(date_trunc('day',now() AT TIME ZONE 'Europe/Prague') AT TIME ZONE 'Europe/Prague') AT TIME ZONE 'UTC'
 HAVING NOT EXISTS(SELECT 1 FROM "KfBulkDay" WHERE kind='tv')
 ON CONFLICT DO NOTHING`;
 let episodes=0,errors=0,step=state[0].step;
 const filmTask=movies(start).catch(e=>{errors++;console.error('[movie import]',e)});
 try{
 let {left}=await progress('tv');
 for(let i=0;i<6&&left>0&&Date.now()-start<10000;i++){
  const n=await seed(source(step));
  left-=n;
  // Revisit a partially consumed page after the next allowance unlocks.
  if(left<=0)break;
  step=step>=489?60:step+1;
  await prisma.$executeRaw`UPDATE "KfTvState" SET step=${step} WHERE id=1`;
 }
 }catch(e){errors++;console.error('[tv discovery]',e)}
 await filmTask;
 await prisma.$executeRaw`INSERT INTO "KfTvQueue"(tmdb,priority) SELECT DISTINCT "tmdbId",90000 FROM "Movie" WHERE approved AND "contentType"='Seriál' AND "tmdbId">0 ON CONFLICT DO NOTHING`;
 const work=await prisma.$queryRaw<Work[]>`SELECT tmdb,priority,cursor_no FROM "KfTvQueue" WHERE due<=now() ORDER BY completed,priority=90000 DESC,due,priority LIMIT 12`;
 async function worker(){
 while(work.length&&Date.now()-start<42000){
 const w=work.shift()!;
 try{const n=await processTitle(w,start+42500);episodes+=n}catch(e){
 errors++;const msg=String(e).slice(0,140);
 await prisma.$executeRaw`UPDATE "KfTvQueue" SET error=${msg},due=now()+interval '8 hours' WHERE tmdb=${w.tmdb}`;
 }
 }
 }
 await Promise.all([worker(),worker(),worker()]);
 const [tv,films]=await Promise.all([progress('tv'),progress('movie')]);
 await recordJob('series',errors?'warning':'ok','Dnes '+tv.stamp+' · Seriály '+tv.used+'/50 · Filmy '+films.used+'/200'+' · Nové epizody '+episodes+' · Chyby '+errors);
 }catch(e){console.error('[series import]',e);await recordJob('series','error','Import TMDB se nezdařil')}
}
