// Warner, Universal, Paramount, Sony, 20th Century, Lionsgate, Marvel,
// Disney, Pixar, A24, Focus Features, NEON, Bontonfilm and CinemArt.
const channels = [
  'UCjmJDM5pRKbUlVIzDYYWb6g',
  'UCq0OueAsdxH6b8nyAspwViw',
  'UCF9imwPMSGz4Vq1NiTWCC7g',
  'UCz97F7dMxBNOfGYu3rx8aCw',
  'UC2-BeLxzUBSs0uSrmzWhJuQ',
  'UCJ6nMHaJPZvsJ-HmUmj1SeA',
  'UCvC4D8onUfXzvjTOM-dBfEA',
  'UC_5niPa-d35gg88HaS7RrIw',
  'UC_IRYSp4auq7hKLvziWVH6w',
  'UCuPivVjnfNo4mb3Oog_frZg',
  'UCU4SM3j_9TNWaSu8KdGV50g',
  'UCpy5dRhZd-JbZP4NsrnLt1w',
  'UCUJBCDgmwXx3XTJ67L4JUhg',
  'UCTGSTfdHaAv7r5VKj90S8qA',
];
export type Release = { key: string; date: Date; title: string; year: string; edition: string; priority: number };

export function variant(name: string, czech: boolean) {
  const clean = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const number = clean.match(/(?:trailer|upoutavka)\s*#?\s*(\d{1,2})\b/)?.[1]
    || clean.match(/\b(\d{1,2})\.?\s*(?:trailer|upoutavka)/)?.[1];
  const edition = /\bteaser\b/.test(clean) ? 'teaser' : /\bfinal(?:ni)?\b/.test(clean)
    ? 'final' : 'trailer-' + (number || '1');
  const cz = czech || /\b(cz|cesk[yea]|czech)\b/.test(clean);
  const priority = !cz ? 0 : /\b(dabing|dubbing|dabovany|dubbed|cz dab)\b/.test(clean) ? 2
    : /\b(titulky|titulkovan[yé]|s titulky|subtitles|cz tit|cz sub)\b/.test(clean) ? 1 : 0;
  return { edition, priority };
}

export function preferCzech<T extends {tmdbId:number; key:string; date:Date; edition:string; priority:number}>(clips: T[]) {
  const byFilm = new Map<number,T[]>();
  for (const clip of clips) {
    const group = byFilm.get(clip.tmdbId) || [];
    group.push(clip);
    byFilm.set(clip.tmdbId, group);
  }
  return [...byFilm.values()].map(group => {
    const newest = group.sort((a,b) => +b.date - +a.date || b.priority-a.priority || a.key.localeCompare(b.key))[0];
    const best = group.find(c => c.priority===2 && sameRelease(c))
      || group.find(c => c.priority===1 && sameRelease(c)) || newest;
    function sameRelease(c: T) {
      return c.edition === newest.edition && +newest.date - +c.date <= 72 * 3600000;
    }
    // Rank the release by its newest upload, independent of the chosen language.
    return { ...best, date: newest.date };
  }).sort((a,b) => +b.date - +a.date);
}

export function languageLabel(priority: number) {
  return priority === 2 ? ' · CZ dabing' : priority === 1 ? ' · CZ titulky' : '';
}

export function languageRank(title: string | null) {
  return title?.endsWith(' · CZ dabing') ? 2 : title?.endsWith(' · CZ titulky') ? 1 : 0;
}

export function parseFeed(xml: string, now: number, czech = false): Release[] {
  const output: Release[] = [];
  for (const [entry] of xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)) {
    const key = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const date = new Date(entry.match(/<published>([^<]+)/)?.[1] || '');
    const name = (entry.match(/<title>([^<]+)/)?.[1] || '')
      .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");
    if (!key || !(+date <= now && +date >= now - 30 * 86400000) || entry.includes('/shorts/')) continue;
    if (!/\btrailer\b|upoutávka/i.test(name) ||
        /\b(season|series|reaction|breakdown|music|recap|rewatch|throwback|hudební|seriál)\b/i.test(name)) continue;
    const year = name.match(/\(((?:19|20)\d{2})\)/)?.[1] || '';
    const title = name.split(/\s*(?:\||\s[-–—]\s|\(\d{4}\)|\b(?:official|teaser|final|trailer|oficiální|finální)\b)/i)[0].trim();
    if (title.length >= 2 && title.length <= 120) output.push({key, date, title, year, ...variant(name, czech)});
  }
  return output.sort((a,b) => +b.date - +a.date);
}

export async function studioTrailers(now: number) {
  const feeds = await Promise.all(channels.map(async id => {
    try {
      const res = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + id,
        { signal: AbortSignal.timeout(4500), cache: 'no-store' });
      if (!res.ok) return [];
      return parseFeed(await res.text(), now, channels.slice(-2).includes(id));
    } catch { return []; }
  }));
  return feeds.flat().sort((a,b) => +b.date - +a.date).slice(0, 32);
}
