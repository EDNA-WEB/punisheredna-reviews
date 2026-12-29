import {recordJob} from './jobHealth';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { findTmdbBySourceId, ensureMovieFromTmdb } from '@/lib/fanFavoritesImport';

import {weeklyTop10} from './imdbChart.mjs';
import seed from './imdbSeed.json';
const IMPORT_BATCH = 3;

export const pendingCount = () => prisma.top10Entry.count({ where: { movieId: null, tmdbId: { not: null }, importError: null } });

export async function importStep() {
  const rows = await prisma.top10Entry.findMany({ where: { movieId: null, tmdbId: { not: null }, importError: null }, orderBy: { rank: 'asc' }, take: IMPORT_BATCH });
  const imported: string[] = [];
  const failed: string[] = [];
  for (const r of rows) {
    try {
      const movieId = await ensureMovieFromTmdb(r.tmdbId!, r.mediaType === 'tv' ? 'tv' : 'movie');
      await prisma.top10Entry.update({ where: { id: r.id }, data: { movieId } });
      imported.push(`${r.rank}. ${r.title}`);
    } catch (error: any) {
      console.error('[top10 import]', r.title, error);
      await prisma.top10Entry.update({ where: { id: r.id }, data: { importError: String(error?.message || 'chyba').slice(0, 300) } });
      failed.push(`${r.rank}. ${r.title}`);
    }
  }
  if (imported.length) revalidateTag('top10',{expire:0});
  return { imported, failed, pending: await pendingCount() };
}

export async function storeChart(raw:any[],now=new Date()){
  try {
    const items = raw
      .map((i) => ({
        sourceId: String(i?.sourceId || '').slice(0, 32),
        title: String(i?.title || '').slice(0, 300).trim(),
        year: Number.isFinite(Number(i?.year)) && Number(i?.year) > 1800 ? Number(i.year) : null
      }))
      .filter((i) => /^tt\d{6,10}$/.test(i.sourceId) && i.title);
    const unique = Array.from(new Map(items.map((i) => [i.sourceId, i])).values()).slice(0, 15);
    if (unique.length < 10) return NextResponse.json({ error: 'Príliš málo titulov, nič sa neuložilo.' }, { status: 400 });

    const found = await Promise.all(unique.map((it) => findTmdbBySourceId(it.sourceId).catch(() => null)));
    const tmdbIds = found.filter(Boolean).map((f) => f!.tmdbId);
    const existing = tmdbIds.length
      ? await prisma.movie.findMany({ where: { tmdbId: { in: tmdbIds } }, select: { id: true, tmdbId: true, contentType: true } })
      : [];

    if(found.filter(Boolean).length<10)throw Error('Incomplete TMDB resolution');
    const used = new Set<string>();
    const rows = unique.map((item, index) => {
      const f = found[index];
      let movieId: string | null = null;
      if (f) {
        const ct = f.mediaType === 'tv' ? 'Seriál' : 'Film';
        const hit = existing.find((m) => m.tmdbId === f.tmdbId && m.contentType === ct);
        if (hit && !used.has(hit.id)) movieId = hit.id;
      }
      if (movieId) used.add(movieId);
      return { rank: index + 1, sourceId: item.sourceId, title: item.title, year: item.year, tmdbId: f?.tmdbId ?? null, mediaType: f?.mediaType ?? null, movieId };
    });

    // Do not replace a working chart with unresolved references.
    for(const row of rows){
      if(used.size>=10)break;
      if(row.movieId||!row.tmdbId||!row.mediaType)continue;
      try{
        const id=await ensureMovieFromTmdb(row.tmdbId,row.mediaType);
        if(!used.has(id)){row.movieId=id;used.add(id)}
      }catch(error){console.error('[IMDb profile]',row.sourceId,error)}
    }
    if(used.size<10)throw Error('Insufficient matching profiles');
    const before=await prisma.top10Entry.findFirst({orderBy:{updatedAt:'desc'}});
    if(before&&before.updatedAt>=now)return NextResponse.json({error:'Outdated chart'},{status:409});
    // Posun v rebríčku (šípky na hlavnej stránke): porovnanie s predchádzajúcim
    // rebríčkom. Ak bot pošle dáta znova v ten istý deň (pražský čas), ponechá sa pôvodné
    // porovnanie (inak by sa všetky šípky zmenili na „bez zmeny“).
    const old = await prisma.top10Entry.findMany({ select: { sourceId: true, rank: true, prevRank: true, updatedAt: true } });
    const oldBy = new Map(old.map((o) => [o.sourceId, o]));
    const pragueDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Prague' });
    const freshSnapshot = !old.length || pragueDay(new Date(Math.max(...old.map((o) => o.updatedAt.getTime())))) !== pragueDay(now);
    const withPrev = rows.map((r) => {
      const o = oldBy.get(r.sourceId);
      const prevRank = !o ? null : freshSnapshot ? o.rank : o.prevRank;
      return { ...r, prevRank };
    });


    await prisma.$transaction([prisma.top10Entry.deleteMany({}), prisma.top10Entry.createMany({ data: withPrev.map((r) => ({ ...r, updatedAt: now })) })]);
    revalidateTag('top10',{expire:0});

    await recordJob('imdb','ok','Uloženo titulů: '+rows.length);
    return NextResponse.json({
      ok: true,
      saved: rows.length,
      matched: rows.filter((r) => r.movieId).length,
      pending: rows.filter((r) => !r.movieId && r.tmdbId).length,
      unresolved: rows.filter((r) => !r.tmdbId).map((r) => `${r.rank}. ${r.title}`)
    });
  } catch (error) {
    await recordJob('imdb','error','Uložení selhalo');console.error('[api/cron/top10]', error);
    return NextResponse.json({ error: 'Uloženie zlyhalo.' }, { status: 500 });
  }
}

export async function refreshChart(){
  const time=Date.now();
  const key='imdb:chart:'+Math.floor(time/900000);
  const claim=await prisma.rateLimitBucket.createMany({
    data:[{key,count:1,resetAt:new Date(time+1800000)}],skipDuplicates:true
  });
  if(!claim.count)return;
  const last=await prisma.top10Entry.findFirst({orderBy:{updatedAt:'desc'}});
  if(!last||time-last.updatedAt.getTime()>=21600000){
    let items;
    let checked=new Date(time);
    try{
      items=await weeklyTop10();
      if(items.length<10)throw Error('Incomplete IMDb chart');
    }catch(error){
      const saved=new Date(seed.at);
      if(time-saved.getTime()>21600000||saved>checked||(last&&last.updatedAt>=saved))throw error;
      console.warn('[IMDb] using verified capture',seed.at);
      items=seed.items;
      checked=saved;
    }
    const result=await storeChart(items,checked);
    if(!result.ok)throw Error('IMDb sync failed: '+result.status);
  }
  for(let i=0;i<5 && Date.now()-time<37000;i++){
    if(!await pendingCount())break;
    await importStep();
  }
}
