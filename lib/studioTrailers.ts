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
export type Release = { key: string; date: Date; title: string; year: string };

export function parseFeed(xml: string, now: number): Release[] {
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
    if (title.length >= 2 && title.length <= 120) output.push({key, date, title, year});
  }
  return output.sort((a,b) => +b.date - +a.date);
}

export async function studioTrailers(now: number) {
  const feeds = await Promise.all(channels.map(async id => {
    try {
      const res = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + id,
        { signal: AbortSignal.timeout(4500), cache: 'no-store' });
      if (!res.ok) return [];
      return parseFeed(await res.text(), now);
    } catch { return []; }
  }));
  return feeds.flat().sort((a,b) => +b.date - +a.date).slice(0, 18);
}
