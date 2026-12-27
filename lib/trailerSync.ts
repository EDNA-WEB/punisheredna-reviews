import { prisma } from './prisma';
import { youtubeVideoId } from './markdown';

const interval = 20 * 60_000;
const day = 86400_000;
type Video = { key: string; type: string; site: string; official: boolean; published_at: string };
type Film = { id: string; tmdbId: number | null; title: string };
type Clip = { key: string; date: Date; film: Film };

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
  const [hot, rotation] = await Promise.all([
    prisma.movie.findMany({ where: { ...where, tmdbId: { in: ids } }, select }),
    prisma.movie.findMany({ where: recent, select, orderBy: { id: 'asc' }, take: 24,
      skip: (Math.floor(now / interval) % Math.max(1, Math.ceil(total / 24))) * 24 })
  ]);
  return [...new Map([...hot, ...newest, ...rotation].map(f => [f.tmdbId, f])).values()];
}

async function collect(films: Film[], now: number) {
  const clips: Clip[] = [];
  let checked = 0, cursor = 0;
  const deadline = Date.now() + 32000;
  async function worker() {
    while (cursor < films.length && Date.now() < deadline) {
      const film = films[cursor++];
      try {
        const video = latestTrailer(await tmdb('movie/' + film.tmdbId + '/videos?language=en-US'), now);
        checked++;
        if (video) clips.push({ key: video.key, date: new Date(video.published_at), film });
      } catch (error) {
        if (error instanceof Error && error.message === 'TMDB HTTP 429') return;
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  if (!checked) throw new Error('No films checked. Verify TMDB and catalogue.');
  return { clips, checked };
}

async function saveClips(clips: Clip[]) {
  if (!clips.length) return 0;
  const existing = await prisma.movieVideo.findMany({
    where: { OR: [{ movieId: { in: clips.map(c => c.film.id) } },
      ...clips.map(c => ({ url: { contains: c.key } }))] },
    select: { url: true }
  });
  // Keep editorial removals, subtitles and manually selected thumbnails intact.
  const seen = new Set(existing.map(v => youtubeVideoId(v.url)));
  const data = clips.sort((a,b) => +b.date - +a.date).flatMap(({ key, film, date }) => {
    if (seen.has(key)) return [];
    seen.add(key);
    return [{
      id: 'tmdb-trailer-' + key, url: 'https://www.youtube.com/watch?v=' + key,
      movieId: film.id, title: film.title, category: 'trailer', featuredOnHome: true, createdAt: date
    }];
  });
  if (!data.length) return 0;
  return (await prisma.movieVideo.createMany({ data, skipDuplicates: true })).count;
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
    const films = await candidates(now);
    const { clips, checked } = await collect(films, now);
    const added = await saveClips(clips);
    const report = { checked, unavailable: films.length - checked, found: clips.length, added };
    console.info('[trailers]', report);
    return report;
  } catch (error) {
    await prisma.rateLimitBucket.deleteMany({ where: { key } });
    throw error;
  }
}
