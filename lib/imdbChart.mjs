const API_URL = 'https://api.graphql.imdb.com/';
const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const SESSION_ID = `${digits(3)}-${digits(7)}-${digits(7)}`;

async function gql(query) {
  const res = await fetch(API_URL, {
    method: 'POST', cache:'no-store',signal:AbortSignal.timeout(9000),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: 'https://www.imdb.com',
      Referer: 'https://www.imdb.com/',
      'x-amzn-sessionid': SESSION_ID,
      'x-imdb-client-name': 'imdb-web-next-localized',
      'x-imdb-user-country': 'US',
      'x-imdb-user-language': 'en-US'
    },
    body: JSON.stringify({ query })
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`rozhranie vrátilo ${res.status}: ${text.slice(0, 200)}`);
  const json = JSON.parse(text);
  if (json.errors?.length && !json.data) throw new Error(`rozhranie hlási chybu: ${json.errors[0].message}`);
  if (json.errors?.length) console.log(`  upozornenie rozhrania: ${json.errors[0].message}`);
  return json.data;
}

function collect(node, out, seen, max = 15) {
  if (!node || typeof node !== 'object' || out.length >= max) return;
  if (Array.isArray(node)) {
    for (const n of node) collect(n, out, seen, max);
    return;
  }
  const id = typeof node.id === 'string' ? node.id : null;
  const title = node.originalTitleText?.text || node.titleText?.text || null;
  if (id && /^tt\d{6,10}$/.test(id) && title && !seen.has(id)) {
    seen.add(id);
    const year = node.releaseYear?.year ?? null;
    out.push({ sourceId: id, title, year: Number.isFinite(year) ? year : null });
  }
  for (const k of Object.keys(node)) collect(node[k], out, seen, max);
}

const NODE = 'node { id titleText { text } originalTitleText { text } releaseYear { year } }';

// 1. spôsob: týždenný rebríček Top 10 (filmy aj seriály spolu)
export async function weeklyTop10() {
  const data = await gql(`query { topMeterTitles(first: 15) { edges { ${NODE} } } }`);
  const out = [];
  collect(data?.topMeterTitles, out, new Set());
  return out;
}
