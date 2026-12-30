import {catalogBackfill} from './catalogPolicy';
import {prisma} from './prisma';

let ready:Promise<void>|undefined;
export function operationalTables(){
 return ready??=(async()=>{
   const [r]=await prisma.$queryRaw<{ok:boolean}[]>`SELECT to_regclass('"KfJob"') IS NOT NULL AND to_regclass('"KfFollow"') IS NOT NULL AND to_regclass('"KfOffers"') IS NOT NULL AS ok`;
   if(!r.ok)await prisma.$transaction(async tx=>{
     await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(6210489)`;
     await tx.$executeRaw`CREATE TABLE IF NOT EXISTS "KfJob" (job text PRIMARY KEY, attempt timestamptz NOT NULL, success timestamptz, status text NOT NULL, detail text NOT NULL);`;
     await tx.$executeRaw`CREATE TABLE IF NOT EXISTS "KfOffers" (movie text NOT NULL REFERENCES "Movie"(id) ON DELETE CASCADE, region text NOT NULL, checked timestamptz NOT NULL, offers jsonb NOT NULL, added jsonb NOT NULL, PRIMARY KEY(movie,region));`;
     await tx.$executeRaw`CREATE INDEX IF NOT EXISTS kfoffers_region ON "KfOffers"(region,checked);`;
     await tx.$executeRaw`CREATE TABLE IF NOT EXISTS "KfFollow" (reader text NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, movie text NOT NULL REFERENCES "Movie"(id) ON DELETE CASCADE, region text NOT NULL, since timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(reader,movie,region));`;
     await tx.$executeRaw`CREATE INDEX IF NOT EXISTS kffollow_movie ON "KfFollow"(movie,region);`;
   });
 })().catch(e=>{ready=undefined;throw e});
}

const jobs={
 series:['Doplňování katalogu TMDB',20,60],
 care:['Kontrola databáze a epizod',20,60],
 trailers:['Trailery',20,50],catalog:[catalogBackfill?'Filmy a seriály':'Filmové novinky',1440,1800],cinema:['Premiéry v kinech',1440,1800],
 imdb:['IMDb',360,480],box:['Box Office USA',600,1440],stream:['Streamovací služby',20,60]
} as const;
type Job=keyof typeof jobs;
type State={job:Job;attempt:Date;success:Date|null;status:string;detail:string};
export async function recordJob(job:Job,status:'ok'|'error'|'warning',detail:string){
 try{
   await operationalTables();
   await prisma.$executeRaw`INSERT INTO "KfJob" (job,attempt,success,status,detail)
     VALUES (${job},now(),CASE WHEN ${status}='ok' THEN now() END,${status},${detail.slice(0,200)})
     ON CONFLICT(job) DO UPDATE SET attempt=excluded.attempt,success=coalesce(excluded.success,"KfJob".success),status=excluded.status,detail=excluded.detail`;
 }catch(e){console.error('[job monitor]',job,e)}
}
export async function health(){
 await operationalTables();
 const [rows,chart,buckets]=await Promise.all([
  prisma.$queryRaw<State[]>`SELECT * FROM "KfJob"`,
  prisma.top10Entry.findFirst({orderBy:{updatedAt:'desc'},select:{updatedAt:true}}),
  prisma.rateLimitBucket.findMany({where:{key:{startsWith:'last:'}},select:{key:true}})
 ]);
 return (Object.keys(jobs) as Job[]).map(job=>{
   const [name,minutes,limit]=jobs[job],r=rows.find(x=>x.job===job);
   const day=buckets.map(x=>x.key).filter(k=>k.startsWith('last:'+job+':')).map(k=>k.split(':').pop()||'').filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort().pop();
   const success=r?.success??(job==='imdb'?chart?.updatedAt:null);
   const stale=success?Date.now()-success.getTime()>limit*60000:day?Date.now()-Date.parse(day)>2*86400000:false;
   const paused=job==='series'&&!catalogBackfill;
   const state=paused?'Pozastaveno':r?.status==='error'?'Chyba':stale?'Zpoždění':r?.status==='warning'?'Prověřit':success||day?'V pořádku':'Čeká na první běh';
   return {name,job,minutes,success,day,attempt:r?.attempt,state,problem:['Chyba','Zpoždění','Prověřit'].includes(state),detail:paused?'Doplňování filmů, seriálů, sérií a epizod je vypnuté. Novinky a trailery zůstávají aktivní.':r?.detail};
 });
}
