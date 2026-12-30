import {catalogBackfill,newFilm} from './catalogPolicy';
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
const years = (e:Entry) => specialYears[e.key] ? [specialYears[e.key]] :
  [-2,-1,0,1].map(n=>String(Number(e.date.slice(0,4)||2027)+n));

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
export async function syncOne(e:Entry) {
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
  if(!old&&!catalogBackfill&&!newFilm(d?.releaseDate||e.date))return;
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
      year:d?.year || specialYears[e.key] || e.date.slice(0,4) || '2027', releaseDate:premiere,
      screenplay:d?.screenplay || null, music:d?.music || null, cinematography:d?.cinematography || null,
      tags:d?.tags || null,budget:d?.budget,boxOffice:d?.boxOffice,
      photos:{create:(d?.photoUrls||[]).map((url:string,order:number)=>({thumbnail:url,full:url,order}))},
      ...(d?.trailerUrl ? {videos:{create:{url:d.trailerUrl,category:'trailer',title}}} : {})
    },select:{id:true}});
    if (!premiere) return;
    const where = {movieId:movie.id,country:'CZ',type:'KINO'};
    const same = await tx.moviePremiereDate.findFirst({where:{...where,releaseDate:premiere}});
    const previous=await tx.moviePremiereDate.findUnique({where:{id:uid(e)}});
    if(previous && previous.movieId!==movie.id) throw Error('Conflicting UFD profile');
    if(previous && +previous.releaseDate!==+premiere) {
      await tx.movie.updateMany({where:{id:movie.id,releaseDate:previous.releaseDate},data:{releaseDate:premiere}});
    }
    if (!same || previous) await tx.moviePremiereDate.upsert({
      where:{id:uid(e)},create:{id:uid(e),...where,releaseDate:premiere,distributor:e.distributor},
      update:{releaseDate:premiere,distributor:e.distributor}
    });
  });
}

// The initial 2027 import is complete. Public visits may refresh missing
// metadata on imported records only, never recreate removed films or dates.
export function queueCinemaBackfill() {
  if (process.env.VERCEL_ENV!=='production' || !process.env.TMDB_READ_ACCESS_TOKEN || Date.now()>=Date.UTC(2028,0,1)) return;
  after(async()=>{
    const now=Date.now();
    const key='cinema27:metadata:'+Math.floor(now/604800000);
    const claim=await prisma.rateLimitBucket.createMany({
      data:[{key,resetAt:new Date(now+8*86400000)}],skipDuplicates:true
    });
    if (!claim.count) return;
    const ids=named.map(uid);
    const items=await prisma.movie.findMany({where:{id:{in:ids},approved:true,
      OR:[{poster:null},{synopsis:null},{tmdbId:null}]},select});
    let next=0;
    async function worker() {
      while(next<items.length && Date.now()<now+43000) {
        const old=items[next++];
        const e=named.find(r=>uid(r)===old.id)!;
        try {
          const id=old.tmdbId || await match(e);
          if (!id) continue;
          if (!old.tmdbId && await prisma.movie.findFirst({where:{tmdbId:id,contentType:'Film'},select:{id:true}})) continue;
          const d=await tmdbGetDetails(id,'movie',AbortSignal.timeout(6000));
          if (d.adult || d.tmdbId!==id) continue;
          const fields={tmdbId:id,poster:d.poster,genres:d.genres,cast:d.cast,synopsis:d.synopsis,
            runtimeMinutes:d.runtimeMinutes,countries:d.countries,director:d.director};
          const data=Object.fromEntries(Object.entries(fields).filter(([k,v])=>v && !old[k as keyof typeof old]));
          if(Object.keys(data).length) await prisma.movie.updateMany({
            where:{id:old.id,approved:true,tmdbId:old.tmdbId,poster:old.poster,synopsis:old.synopsis},data
          });
        } catch(error) {console.error('[cinema metadata]',old.id,error);}
      }
    }
    await Promise.all([worker(),worker(),worker()]);
    revalidatePath('/kino/rocny-prehlad');
  });
}
