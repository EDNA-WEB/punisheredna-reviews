import {catalogBackfill,newFilm} from './catalogPolicy';
import {usableName} from './seriesLanguage';
import {recordJob} from './jobHealth';
import { variant, preferCzech, languageLabel, studioTrailers, type Release } from './studioTrailers';
import { tmdbGetDetails } from './tmdb';
import { slugify } from './slugify';
import { prisma } from './prisma';
import { youtubeVideoId } from './markdown';

const interval = 20 * 60_000;
const day = 86400_000;
type Video = { name?: string; key: string; type: string; site: string; official: boolean; published_at: string };
type SeasonInfo = { season_number: number; air_date: string | null; episode_count: number; overview: string };
type Clip = { tv?: boolean; season?: SeasonInfo; edition: string; priority: number; key: string; date: Date; tmdbId: number };
type Match = { id: number; title: string; original_title: string; release_date: string; adult: boolean };
export function latestTrailer(results: Video[], now: number) {
  return results.filter(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official === true &&
    /^[\w-]{11}$/.test(v.key) && Date.parse(v.published_at) <= now && Date.parse(v.published_at) >= now - 90 * day)
    .sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
}

async function tmdbJson(path: string) {
  const res = await fetch('https://api.themoviedb.org/3/' + path, {
    headers: { Authorization: 'Bearer ' + process.env.TMDB_READ_ACCESS_TOKEN },
    signal: AbortSignal.timeout(4000), cache: 'no-store'
  });
  if (!res.ok) throw new Error('TMDB HTTP ' + res.status);
  return res.json();
}

async function tmdb(path: string) {
  const data = await tmdbJson(path);
  if (!Array.isArray(data.results)) throw new Error('Invalid TMDB response');
  return data.results;
}

async function candidates(now: number) {
  const where = { approved: true, contentType: 'Film', tmdbId: { gt: 0 } };
  const select = { id: true, tmdbId: true, title: true };
  const year = new Date(now).getUTCFullYear();
  const recent = { ...where, year: { in: [String(year-1), String(year), String(year+1), String(year+2)] } };
  const [trending, upcoming, total, newest] = await Promise.all([
    tmdb('trending/movie/day').catch(() => []),
    tmdb('movie/upcoming?region=US').catch(() => []),
    prisma.movie.count({ where: recent }),
    prisma.movie.findMany({ where, select, orderBy: { createdAt: 'desc' }, take: 8 })
  ]);
  const ids = [...new Set<number>([...trending,...upcoming].map(x => x.id).filter(Number.isInteger))];
  const rotation = await prisma.movie.findMany({ where: recent, select, orderBy: { id: 'asc' }, take: 24,
    skip: (Math.floor(now / interval) % Math.max(1, Math.ceil(total / 24))) * 24 });
  return [...new Set([...ids, ...[...newest, ...rotation].map(f => f.tmdbId).filter((id): id is number => !!id)])];
}

export function matchFilm(release: Release, results: Match[]) {
  const title = slugify(release.title);
  if (!title) return;
  const matches = results.filter(m => !m.adult && [m.title, m.original_title].some(t => t && slugify(t) === title)
    && (release.year ? m.release_date?.startsWith(release.year)
      : Number(m.release_date?.slice(0,4)) >= release.date.getUTCFullYear()-1));
  if (matches.length === 1) return matches[0].id;
}

async function collect(ids: number[], releases: Release[], now: number) {
  const clips: Clip[] = [];
  let checked = 0, cursor = 0;
  const tasks = [
    ...releases.map(r => async () => {
      const results = await tmdb('search/movie?language=cs-CZ&include_adult=false&query=' + encodeURIComponent(r.title));
      const tmdbId = matchFilm(r, results);
      if (tmdbId) clips.push({...r, tmdbId});
    }),
    ...ids.map(tmdbId => async () => {
      const video = latestTrailer(await tmdb('movie/' + tmdbId + '/videos?language=en-US'), now);
      if (video) {
        clips.push({ key: video.key, date: new Date(video.published_at), tmdbId, ...variant(video.name || '', false) });
        const local: Video[] = await tmdb('movie/' + tmdbId + '/videos?language=cs-CZ').catch(() => []);
        for (const v of local) {
          if (!latestTrailer([v], now)) continue;
          clips.push({ key: v.key, date: new Date(v.published_at), tmdbId, ...variant(v.name || '', true) });
        }
      }
    })
  ];
  async function worker() {
    while (cursor < tasks.length && Date.now() < now + 28000) {
      try {
        await tasks[cursor++]();
        checked++;
      } catch (error) {
        if (error instanceof Error && error.message === 'TMDB HTTP 429') return;
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  if (!checked) throw new Error('No films checked. Verify TMDB and catalogue.');
  return { clips, checked };
}

export function knownSeries(votes: number, dailyRank: number) {
  return votes >= 500 || (dailyRank >= 1 && dailyRank <= 10);
}

export function trailerSeason(name: string) {
  const match = name.match(/\bseason\s+(\d{1,2})\b|\bs(\d{1,2})\b|(\d{1,2})\.\s*(?:série|řada)/i);
  return match ? Number(match[1] || match[2] || match[3]) : 0;
}

async function seriesClips(now: number) {
  const [daily, popular, local] = await Promise.all([
    tmdb('trending/tv/day').catch(() => []),
    tmdb('tv/popular?page=' + (1 + Math.floor(now / interval) % 8)).catch(() => []),
    prisma.movie.findMany({ where: { contentType: 'Seriál', approved: true, tmdbVoteCount: { gte: 500 }, tmdbId: {gt:0} },
      orderBy: { tmdbPopularity:'desc' }, take: 12, select: { tmdbId:true } })
  ]);
  const ranks = new Map<number,number>(daily.map((x: Match,i: number) => [x.id,i+1]));
  const ids = [...new Set<number>([...daily,...popular].filter(x => !x.adult && knownSeries(x.vote_count, ranks.get(x.id) || 0))
    .map(x=>x.id).concat(local.map(x=>x.tmdbId)).filter(Number.isInteger))];
  const clips: Clip[] = [];
  let cursor = 0, checked = 0;
  async function check(tmdbId: number) {
    const show = await tmdbJson('tv/' + tmdbId + '?language=en-US&append_to_response=videos');
    if (show.adult || !knownSeries(show.vote_count, ranks.get(tmdbId) || 0)) return;
    checked++;
    const seasons: SeasonInfo[] = (show.seasons || []).filter((s:SeasonInfo) => s.season_number > 0);
    const add = (videos: Video[], czech: boolean, source?: SeasonInfo) => {
      for (const v of videos) {
        if (!latestTrailer([v],now)) continue;
        const number = trailerSeason(v.name || '');
        const season = source || seasons.find(s => s.season_number === number);
        if (number && season && season.season_number !== number) continue;
        const version = variant(v.name || '', czech);
        clips.push({tmdbId, tv:true, key:v.key, date:new Date(v.published_at), season,
          priority:version.priority, edition:(season?.season_number || 0)+'-'+version.edition});
      }
    };
    add(show.videos?.results || [],false);
    const last = seasons.sort((a,b)=>b.season_number-a.season_number)[0];
    if (last && (!last.air_date || Date.parse(last.air_date) > now-120*day)) {
      const url = 'tv/'+tmdbId+'/season/'+last.season_number+'/videos?language=';
      const [en,cs] = await Promise.all(['en-US','cs-CZ'].map(l=>tmdb(url+l).catch(()=>[])));
      add(en,false,last);
      add(cs,true,last);
    }
    if (clips.some(c=>c.tmdbId===tmdbId)) {
      add(await tmdb('tv/'+tmdbId+'/videos?language=cs-CZ').catch(()=>[]),true);
    }
  }
  async function worker() {
    while (cursor<ids.length && Date.now()<now+26000) {
      try { await check(ids[cursor++]); }
      catch (error) { if (error instanceof Error && error.message==='TMDB HTTP 429') return; }
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  // A trailer may be listed on both the show and season. Keep the specific link.
  const scoped = new Set(clips.filter(c => c.season).map(c => c.key));
  return {clips:clips.filter(c => c.season || !scoped.has(c.key)),checked};
}

async function persist({key, date, tmdbId, priority, tv, season}: Clip) {
  const contentType = tv ? 'Seriál' : 'Film';
  const label = (tv ? season ? ' · '+season.season_number+'. série' : ' · Seriál' : '') + languageLabel(priority);
  const video = { id: (tv ? 'tmdb-tv-' : 'tmdb-trailer-') + key, url: 'https://www.youtube.com/watch?v=' + key,
    category: 'trailer', featuredOnHome: true, createdAt: date };
  const existing = await prisma.movie.findFirst({ where: { tmdbId, contentType },
    select: { id: true, title: true, approved: true } });
  async function attach(tx: Pick<typeof prisma, 'season'|'movieVideo'>, movie:{id:string;title:string}) {
    const releaseDate = season?.air_date ? new Date(season.air_date) : null;
    const target = season && (!catalogBackfill
      ? await tx.season.findUnique({where:{movieId_number:{movieId:movie.id,number:season.season_number}},select:{id:true}})
      : await tx.season.upsert({
      where: {movieId_number:{movieId:movie.id,number:season.season_number}}, update:{},
      create: {movieId:movie.id, number:season.season_number, order:season.season_number,
        year:season.air_date?.slice(0,4) || null, releaseDate, episodeCount:season.episode_count || 0,
        released:!!releaseDate && releaseDate <= new Date() }
    }));
    await tx.movieVideo.create({data:{...video, movieId:movie.id, seasonId:target?.id, title:movie.title+label}});
  }
  if (existing) {
    if (!existing.approved) return false;
    if (season) await prisma.$transaction(tx=>attach(tx,existing));
    else await attach(prisma,existing);
    return true;
  }
  const d = await tmdbGetDetails(tmdbId, tv ? 'tv' : 'movie', AbortSignal.timeout(6000));
  if (tv&&!usableName(d.title))return false;
  if (d.adult || !d.title || d.tmdbId !== tmdbId) return false;
  const names = [d.title, d.originalTitle].filter(Boolean);
  const local = await prisma.movie.findMany({
    where: { tmdbId: null, contentType, year: d.year || null,
      OR: [{ title: { in: names, mode: 'insensitive' } }, { originalTitle: { in: names, mode: 'insensitive' } }] },
    select: { id: true, approved: true, title: true }, take: 2
  });
  if (local.length) {
    if (local.length !== 1 || !d.year || !local[0].approved) return false;
    if (season) {
      await prisma.$transaction(async tx => {
        await tx.movie.update({where:{id:local[0].id,tmdbId:null}, data:{tmdbId}});
        await attach(tx,local[0]);
      });
      return true;
    }
    await prisma.movie.update({ where: { id: local[0].id, tmdbId: null },
      data: { tmdbId, videos: { create: { ...video, title: local[0].title + label } } } });
    return true;
  }
  if(!catalogBackfill&&(tv||!newFilm(d.releaseDate)))return false;
  const slug = (slugify(d.title) || 'film') + (tv ? '-tv-' : '-') + tmdbId;
  const data = {
    title: d.title, originalTitle: tv?usableName(d.originalTitle)||d.title:d.originalTitle || null, slug, tmdbId, approved: true, contentType,
    year: d.year || null, releaseDate: d.releaseDate ? new Date(d.releaseDate) : null,
    poster: d.poster, genres: d.genres || null, countries: d.countries || null,
    runtimeMinutes: d.runtimeMinutes, director: d.director || null, screenplay: d.screenplay || null,
    cinematography: d.cinematography || null, music: d.music || null, cast: d.cast || null,
    synopsis: d.synopsis || null, tags: d.tags || null, budget: d.budget, boxOffice: d.boxOffice,
    photos: { create: d.photoUrls.map((url: string, order: number) => ({ thumbnail: url, full: url, order })) },
  };
  if (season) {
    await prisma.$transaction(async tx => {
      const movie = await tx.movie.create({data});
      await attach(tx,movie);
    });
  } else {
    await prisma.movie.create({data:{...data,videos:{create:{...video,title:d.title+label}}}});
  }
  return true;
}

async function saveClips(clips: Clip[], now: number) {
  if (!clips.length) return 0;
  clips = preferCzech(clips);
  const existing = await prisma.movieVideo.findMany({
    where: { OR: clips.map(c => ({ url: { contains: c.key } })) }, select: { id: true, url: true, title: true, createdAt: true }
  });
  const seen = new Set(existing.map(v => youtubeVideoId(v.url)));
  for (const c of clips) {
    if (!c.priority) continue;
    const saved = existing.find(v => v.id === (c.tv ? 'tmdb-tv-' : 'tmdb-trailer-') + c.key);
    if (!saved) continue;
    const title = (saved.title || '').replace(/ · CZ (dabing|titulky)$/, '') + languageLabel(c.priority);
    if (saved.title !== title || +saved.createdAt < +c.date) {
      await prisma.movieVideo.update({where:{id:saved.id}, data:{title, createdAt:new Date(Math.max(+saved.createdAt,+c.date))}});
    }
  }
  const fresh = clips.filter(c => {
    if (seen.has(c.key)) return false;
    seen.add(c.key);
    return true;
  });
  let added = 0, failed = 0;
  for (let i=0; i<Math.min(12,fresh.length) && Date.now()<now+46000; i+=3) {
    const batch = await Promise.allSettled(fresh.slice(i,i+3).map(persist));
    for (const result of batch) {
      if (result.status === 'rejected') { failed++; console.error('[trailer profile]', result.reason); }
      else if (result.value) added++;
    }
  }
  if (failed && !added) throw new Error('Trailer profile import failed');
  return added;
}

export async function syncTrailers() {
  if (!process.env.TMDB_READ_ACCESS_TOKEN){await recordJob('trailers','error','Chybí nastavení TMDB');throw new Error('Missing TMDB configuration')}
  const now = Date.now();
  // One claim per UTC slot, shared by scheduled jobs and homepage fallbacks.
  const key = 'trailers:film-tv:' + Math.floor((now - 7 * 60000) / interval);
  const claim = await prisma.rateLimitBucket.createMany({
    data: [{ key, count: 1, resetAt: new Date(now + 2 * interval) }], skipDuplicates: true
  });
  if (!claim.count) return { skipped: true };
  try {
    let seriesFailed=false;
    const [movies, series] = await Promise.all([
      Promise.all([candidates(now),studioTrailers(now)]).then(async ([films,releases]) =>
        ({films,releases,...await collect(films,releases,now)})),
      seriesClips(now).catch(error=>{seriesFailed=true;console.error('[series trailers]',error);return {checked:0,clips:[]};})
    ]);
    const {films,releases,clips,checked}=movies;
    const [added,seriesAdded] = await Promise.all([saveClips(clips,now),saveClips(series.clips,now)]);
    const report = { checked, seriesChecked:series.checked, seriesAdded, studioReleases: releases.length, unavailable: films.length + releases.length - checked, found: clips.length, added };
    console.info('[trailers]', report);
    await recordJob('trailers',seriesFailed||!checked?'warning':'ok','Ověřeno: '+(checked+series.checked)+' · Přidáno: '+(added+seriesAdded)+(seriesFailed?' · Seriály nedostupné':''));
    return report;
  } catch (error) {
    await recordJob('trailers','error','Kontrola trailerů se nezdařila');
    await prisma.rateLimitBucket.deleteMany({ where: { key } });
    throw error;
  }
}
