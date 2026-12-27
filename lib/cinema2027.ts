import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from './prisma';
import { slugify } from './slugify';
import { tmdbGetDetails } from './tmdb';
import plan from './cinema2027.json';

// UFD 48/2026, 21 Dec 2026, sheet BUDE. Keys identify source rows.
// Excludes struck rows, festivals, industry events and live stage broadcasts.
type Entry = typeof plan[number];
type Hit = { id: number; title: string; original_title: string; release_date: string; adult: boolean };
const named = plan.filter(e => !e.slot);
const uid = (e:Entry) => 'ufd27-' + e.key;
const names = (e:Entry) => [e.title,e.original];
const norm = (v:string) => slugify(v || '').replace(/-/g,'');
const specialYears: Record<number,string> = {29:'1970',67:'1977',106:'1977',154:'1982',158:'2014',159:'2020'};
const years = (e:Entry) => specialYears[e.key] ? [specialYears[e.key]] : ['2025','2026','2027','2028'];

async function match(e:Entry) {
  async function lookup(path:string):Promise<Hit[]> {
    const res = await fetch('https://api.themoviedb.org/3/'+path, {
      headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},
      signal:AbortSignal.timeout(4500),cache:'no-store'
    });
    if (!res.ok) throw new Error('TMDB '+res.status);
    const data = await res.json();
    return data.movie_results || data.results || [];
  }
  if (e.imdb) {
    const hits = await lookup('find/'+e.imdb+'?external_source=imdb_id&language=cs-CZ');
    if (hits.length===1 && !hits[0].adult) return hits[0].id;
  }
  const aliases = names(e).map(norm).filter(Boolean);
  for (const q of new Set([e.original,e.title])) {
    const hits = await lookup('search/movie?language=cs-CZ&include_adult=false&query='+encodeURIComponent(q));
    const good = hits.filter(h=> !h.adult && years(e).includes(h.release_date?.slice(0,4))
      && [h.title,h.original_title].some(t=>aliases.includes(norm(t))));
    if (good.length===1) return good[0].id;
  }
  return null;
}

const select = {id:true,slug:true,title:true,originalTitle:true,tmdbId:true,approved:true,poster:true,genres:true,cast:true,year:true,synopsis:true,director:true,runtimeMinutes:true,countries:true,distributor:true};
async function syncOne(e:Entry) {
  const tmdbId = await match(e);
  const hits = await prisma.movie.findMany({where:{contentType:'Film',OR:[
    {id:uid(e)}, ...(tmdbId ? [{tmdbId}] : []),
    {year:{in:years(e)},OR:[{title:{in:names(e),mode:'insensitive'}},{originalTitle:{in:names(e),mode:'insensitive'}}]}
  ]},select});
  const candidates = hits.filter(h=>!tmdbId || !h.tmdbId || h.tmdbId===tmdbId);
  const old = candidates.find(m=>tmdbId && m.tmdbId===tmdbId) || candidates.find(m=>m.id===uid(e)) ||
    (candidates.length===1 ? candidates[0] : null);
  if ((old && !old.approved) || (!old && candidates.length>1)) throw new Error('Needs editorial matching: '+e.key);
  const d = tmdbId ? await tmdbGetDetails(tmdbId,'movie',AbortSignal.timeout(7000)) : null;
  if (d?.adult || (d && d.tmdbId!==tmdbId)) throw new Error('Invalid film: '+e.key);
  const premiere = e.date ? new Date(e.date+'T00:00:00.000Z') : null;
  const title = e.title === e.original && d?.title ? d.title : e.title;
  const fields = {
    poster:d?.poster || null, genres:d?.genres || null, director:d?.director || null,
    countries:d?.countries || null, runtimeMinutes:d?.runtimeMinutes || null, cast:d?.cast || null,
    synopsis:d?.synopsis || null, distributor:e.distributor, tmdbId, originalTitle:e.original
  };
  await prisma.$transaction(async tx=>{
    const movie = old ? await tx.movie.update({
      where:{id:old.id,approved:true},
      data:Object.fromEntries(Object.entries(fields).filter(([k,v])=>v && !old[k as keyof typeof old])),
      select:{id:true}
    }) : await tx.movie.create({data:{
      ...fields,id:uid(e),slug:(slugify(title)||'film')+'-'+uid(e),title,contentType:'Film',approved:true,
      year:d?.year || specialYears[e.key] || '2027', releaseDate:premiere,
      screenplay:d?.screenplay || null, music:d?.music || null, cinematography:d?.cinematography || null,
      tags:d?.tags || null,budget:d?.budget,boxOffice:d?.boxOffice,
      photos:{create:(d?.photoUrls||[]).map((url:string,order:number)=>({thumbnail:url,full:url,order}))},
      ...(d?.trailerUrl ? {videos:{create:{url:d.trailerUrl,category:'trailer',title}}} : {})
    },select:{id:true}});
    if (!premiere) return;
    const where = {movieId:movie.id,country:'CZ',type:'KINO'};
    const same = await tx.moviePremiereDate.findFirst({where:{...where,releaseDate:premiere}});
    if (!same) await tx.moviePremiereDate.upsert({
      where:{id:uid(e)},create:{id:uid(e),...where,releaseDate:premiere,distributor:e.distributor},
      update:{releaseDate:premiere,distributor:e.distributor}
    });
  });
}

// Resumable, bounded production backfill. No network or import work in the rendering path.
export function queueCinemaBackfill() {
  if (process.env.VERCEL_ENV!=='production' || !process.env.TMDB_READ_ACCESS_TOKEN) return;
  after(async()=>{
    const deadline=Date.now()+43000;
    const keys=named.map(e=>'cinema48:'+uid(e));
    const done = new Set((await prisma.rateLimitBucket.findMany({where:{key:{in:keys}},select:{key:true}})).map(r=>r.key));
    if (done.size===keys.length) return;
    const lock='cinema48:running';
    await prisma.rateLimitBucket.deleteMany({where:{key:lock,resetAt:{lt:new Date()}}});
    const claim=await prisma.rateLimitBucket.createMany({data:[{key:lock,resetAt:new Date(Date.now()+65000)}],skipDuplicates:true});
    if (!claim.count) return;
    try {
      const remaining=named.filter(e=>!done.has('cinema48:'+uid(e)));
      let next=0;
      async function worker(){
        while (next<remaining.length && Date.now()<deadline) {
          const e=remaining[next++];
          try {
            await syncOne(e);
            await prisma.rateLimitBucket.createMany({data:[{key:'cinema48:'+uid(e),resetAt:new Date('2028-02-01')}],skipDuplicates:true});
          } catch(error) {console.error('[cinema 2027]',e.key,error);}
        }
      }
      await Promise.all([worker(),worker(),worker(),worker()]);
      revalidatePath('/kino/rocny-prehlad');
      revalidatePath('/kino');
    } finally {await prisma.rateLimitBucket.deleteMany({where:{key:lock}});}
  });
}
