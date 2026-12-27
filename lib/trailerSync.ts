import { variant, preferCzech, languageLabel, studioTrailers, type Release } from './studioTrailers';
import { tmdbGetDetails } from './tmdb';
import { slugify } from './slugify';
import { prisma } from './prisma';
import { youtubeVideoId } from './markdown';

const interval = 20 * 60_000;
const day = 86400_000;
type Video = { name?: string; key: string; type: string; site: string; official: boolean; published_at: string };
type Clip = { edition: string; priority: number; key: string; date: Date; tmdbId: number };
type Match = { id: number; title: string; original_title: string; release_date: string; adult: boolean };
export function latestTrailer(results: Video[], now: number) {
  return results.filter(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official === true &&
    /^[\w-]{11}$/.test(v.key) && Date.parse(v.published_at) <= now && Date.parse(v.published_at) >= now - 90 * day)
    .sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
}

async function tmdb(path: string) {
  const res = await fetch('https://api.themoviedb.org/3/' + path, {
    headers: { Authorization: 'Bearer ' + process.env.TMDB_READ_ACCESS_TOKEN },
    signal: AbortSignal.timeout(4000), cache: 'no-store'
  });
  if (!res.ok) throw new Error('TMDB HTTP ' + res.status);
  const data = await res.json();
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

async function persist({key, date, tmdbId, priority}: Clip) {
  const label = languageLabel(priority);
  const video = { id: 'tmdb-trailer-' + key, url: 'https://www.youtube.com/watch?v=' + key,
    category: 'trailer', featuredOnHome: true, createdAt: date };
  const existing = await prisma.movie.findFirst({ where: { tmdbId, contentType: 'Film' },
    select: { id: true, title: true, approved: true } });
  if (existing) {
    if (!existing.approved) return false;
    await prisma.movieVideo.create({data: { ...video, title: existing.title + label, movieId: existing.id }});
    return true;
  }
  const d = await tmdbGetDetails(tmdbId, 'movie', AbortSignal.timeout(6000));
  if (d.adult || !d.title || d.tmdbId !== tmdbId) return false;
  const names = [d.title, d.originalTitle].filter(Boolean);
  const local = await prisma.movie.findMany({
    where: { tmdbId: null, contentType: 'Film', year: d.year || null,
      OR: [{ title: { in: names, mode: 'insensitive' } }, { originalTitle: { in: names, mode: 'insensitive' } }] },
    select: { id: true, approved: true, title: true }, take: 2
  });
  if (local.length) {
    if (local.length !== 1 || !d.year || !local[0].approved) return false;
    await prisma.movie.update({ where: { id: local[0].id, tmdbId: null },
      data: { tmdbId, videos: { create: { ...video, title: local[0].title + label } } } });
    return true;
  }
  const slug = (slugify(d.title) || 'film') + '-' + tmdbId;
  await prisma.movie.create({ data: {
    title: d.title, originalTitle: d.originalTitle || null, slug, tmdbId, approved: true, contentType: 'Film',
    year: d.year || null, releaseDate: d.releaseDate ? new Date(d.releaseDate) : null,
    poster: d.poster, genres: d.genres || null, countries: d.countries || null,
    runtimeMinutes: d.runtimeMinutes, director: d.director || null, screenplay: d.screenplay || null,
    cinematography: d.cinematography || null, music: d.music || null, cast: d.cast || null,
    synopsis: d.synopsis || null, tags: d.tags || null, budget: d.budget, boxOffice: d.boxOffice,
    photos: { create: d.photoUrls.map((url: string, order: number) => ({ thumbnail: url, full: url, order })) },
    videos: { create: { ...video, title: d.title + label } }
  } });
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
    const saved = existing.find(v => v.id === 'tmdb-trailer-' + c.key);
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
  if (!process.env.TMDB_READ_ACCESS_TOKEN) throw new Error('Missing TMDB configuration');
  const now = Date.now();
  // One claim per UTC slot, shared by scheduled jobs and homepage fallbacks.
  const key = 'trailers:' + Math.floor((now - 7 * 60000) / interval);
  const claim = await prisma.rateLimitBucket.createMany({
    data: [{ key, count: 1, resetAt: new Date(now + 2 * interval) }], skipDuplicates: true
  });
  if (!claim.count) return { skipped: true };
  try {
    const [films, releases] = await Promise.all([candidates(now), studioTrailers(now)]);
    const { clips, checked } = await collect(films, releases, now);
    const added = await saveClips(clips, now);
    const report = { checked, studioReleases: releases.length, unavailable: films.length + releases.length - checked, found: clips.length, added };
    console.info('[trailers]', report);
    return report;
  } catch (error) {
    await prisma.rateLimitBucket.deleteMany({ where: { key } });
    throw error;
  }
}
