import {prisma} from './prisma';
import {operationalTables,recordJob} from './jobHealth';
import {additions,normalize,services,providerIds,serviceLink,type Card,type Snapshot} from './streamOffers';

type Film={id:string;tmdbId:number|null;contentType:string};
type Saved={offers:Snapshot;added:Record<string,string>;checked:Date};
const hour=3600000;
async function tmdb(path:string){
 const response=await fetch('https://api.themoviedb.org/3/'+path,{headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},signal:AbortSignal.timeout(5500),cache:'no-store'});
 if(!response.ok)throw Error('TMDB '+response.status);
 return response.json();
}
async function save(id:string,region:string,raw:any,checked:Date){
 const next=normalize(raw,region);
 return prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${id+':'+region})::bigint)`;
  const [old]=await tx.$queryRaw<Saved[]>`SELECT offers,added,checked FROM "KfOffers" WHERE movie=${id} AND region=${region}`;
  if(old&&old.checked>=checked)return old;
  const added=additions(old?.offers,old?.added||{},next,checked.toISOString());
  await tx.$executeRaw`INSERT INTO "KfOffers" (movie,region,checked,offers,added) VALUES
   (${id},${region},${checked},${JSON.stringify(next)}::jsonb,${JSON.stringify(added)}::jsonb)
   ON CONFLICT(movie,region) DO UPDATE SET checked=excluded.checked,offers=excluded.offers,added=excluded.added`;
  return {offers:next,added,checked};
 });
}
async function refresh(m:Film,regions:string[]){
 const now=new Date();
 const raw=await tmdb((m.contentType==='Seriál'?'tv':'movie')+'/'+m.tmdbId+'/watch/providers');
 if(raw.id!==m.tmdbId)throw Error('Invalid TMDB title');
 return Promise.all(regions.map(region=>save(m.id,region,raw,now)));
}
export async function offers(m:Film,region:string,userId?:string){
 await operationalTables();
 const [stored]=await prisma.$queryRaw<Saved[]>`SELECT offers,added,checked FROM "KfOffers" WHERE movie=${m.id} AND region=${region}`;
 let data=stored,stale=false;
 if(!data||Date.now()-data.checked.getTime()>12*hour){
  try{[data]=await refresh(m,[region])}
  catch(err){if(!data)throw err;stale=true}
 }
 const direct=region==='CZ'?await prisma.movieStreamingService.findMany({where:{movieId:m.id},select:{url:true,streamingService:{select:{name:true}}}}):[];
 const items=data.offers.items.map(p=>{
   const match=direct.find(d=>d.streamingService.name.toLowerCase()===p.name.toLowerCase());
   return {...p,url:match?serviceLink(p.name,match.url):undefined};
 });
 const followed=userId?await prisma.$queryRaw`SELECT 1 FROM "KfFollow" WHERE reader=${userId} AND movie=${m.id} AND region=${region}` as unknown[]:[];
 return {region,items,link:data.offers.link,checked:data.checked,stale,logged:!!userId,following:!!followed.length};
}

export async function checkStreams(){
 const start=Date.now();
 const key='offers:'+Math.floor((start-420000)/1200000);
 const claim=await prisma.rateLimitBucket.createMany({data:[{key,count:1,resetAt:new Date(start+hour)}],skipDuplicates:true});
 if(!claim.count)return;
 try{
  await operationalTables();
  const queue=await prisma.$queryRaw<(Film&{regions:string[]})[]>`
   SELECT m.id,m."contentType",m."tmdbId",array_agg(distinct f.region) FILTER(WHERE f.region IS NOT NULL) AS regions
   FROM "Movie" m LEFT JOIN "KfFollow" f ON f.movie=m.id
   LEFT JOIN "KfOffers" o ON o.movie=m.id AND o.region=coalesce(f.region,'CZ')
   WHERE m.approved AND m."tmdbId" IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM "RateLimitBucket" b WHERE b.key='stream-retry:'||m.id AND b."resetAt">now())
   AND (o.checked IS NULL OR o.checked<now()-interval '12 hours')
   GROUP BY m.id ORDER BY (count(f.reader)>0) DESC,min(o.checked) NULLS FIRST,m."createdAt" DESC LIMIT 48`;
  let done=0,failed=0;
  async function worker(){
    while(queue.length&&Date.now()-start<38000){
     const m=queue.shift()!;
     try{await refresh(m,Array.from(new Set(['CZ','SK',...m.regions||[]])));done++}catch{failed++;const key="stream-retry:"+m.id,resetAt=new Date(Date.now()+hour);await prisma.rateLimitBucket.upsert({where:{key},create:{key,count:1,resetAt},update:{resetAt}});if(failed>=6&&!done)break}
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  await recordJob('stream',failed?done?'warning':'error':'ok','Ověřeno: '+done+' · Chyby: '+failed);
 }catch(e){await recordJob('stream','error','Kontrola nabídky selhala');console.error('[streams]',e)}
}

export async function streamingList(region:string,service:number,en:boolean){
 await operationalTables();
 const rows=await prisma.$queryRaw<{slug:string;title:string;originalTitle:string|null;poster:string;provider:string;added:string}[]>`
  SELECT m.slug,m.title,m."originalTitle",m.poster,p->>'name' AS provider,o.added->>(p->>'id') AS added
  FROM "KfOffers" o JOIN "Movie" m ON o.movie=m.id CROSS JOIN LATERAL jsonb_array_elements(o.offers->'items') p
  WHERE o.region=${region} AND m.approved AND m.poster IS NOT NULL AND o.checked>now()-interval '7 days'
   AND p->>'mode'='flatrate' AND o.added->>(p->>'id')>${new Date(Date.now()-30*24*hour).toISOString()}
   AND (${service}::int=-1 OR (p->>'id')=ANY(${(providerIds[service]||'').split('|')}::text[]))
  ORDER BY added DESC LIMIT 30`;
 const cards:Card[]=[],seen=new Set<string>();
 function add(m:{slug:string;title:string;originalTitle:string|null;poster:string|null},provider:string,fresh:boolean){
   if(!m.poster||seen.has(m.slug))return;
   seen.add(m.slug);cards.push({slug:m.slug,title:en&&m.originalTitle||m.title,poster:m.poster,provider,fresh});
 }
 rows.forEach(m=>add(m,m.provider,true));
 if(cards.length>=12)return cards.slice(0,16);
 const ids=service<0?providerIds.join('|'):providerIds[service];
 const types=['movie','tv'];
 const groups=await Promise.all(types.map(async kind=>{
   const data=await tmdb('discover/'+kind+'?watch_region='+region+'&with_watch_providers='+encodeURIComponent(ids)+'&with_watch_monetization_types=flatrate&include_adult=false&sort_by=popularity.desc');
   const keys=(data.results||[]).map((r:any)=>r.id).filter(Number.isInteger) as number[];
   const titles=await prisma.movie.findMany({where:{approved:true,contentType:kind==='tv'?'Seriál':'Film',tmdbId:{in:keys}},select:{slug:true,tmdbId:true,title:true,originalTitle:true,poster:true}});
   return titles.sort((a,b)=>keys.indexOf(a.tmdbId!)-keys.indexOf(b.tmdbId!));
 }).map(p=>p.catch(()=>null)));
 for(let i=0;i<20;i++)for(const g of groups)if(g?.[i])add(g[i],services[service]||'',false);
 if(!cards.length){
  const stored=await prisma.$queryRaw<{slug:string;title:string;originalTitle:string|null;poster:string;provider:string}[]>`
   SELECT m.slug,m.title,m."originalTitle",m.poster,p->>'name' AS provider
   FROM "KfOffers" o JOIN "Movie" m ON o.movie=m.id CROSS JOIN LATERAL jsonb_array_elements(o.offers->'items') p
   WHERE o.region=${region} AND m.approved AND m.poster IS NOT NULL AND o.checked>now()-interval '7 days'
   AND p->>'mode'='flatrate' AND (p->>'id')=ANY(${ids.split('|')}::text[]) ORDER BY o.checked DESC LIMIT 40`;
  stored.forEach(m=>add(m,m.provider,false));
  if(!cards.length&&groups.every(g=>!g))throw Error('Discovery unavailable');
 }
 return cards.slice(0,16);
}
