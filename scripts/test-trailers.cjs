const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const films = [1,2,3,4].map(i => ({id: String(i), tmdbId: i, title: 'Film '+i, slug: 'film-'+i}));
const rows = [];
const claims = new Set();
const prisma = {
  movie: { findMany: async () => films, count: async () => films.length },
  rateLimitBucket: {
    createMany: async ({data:[{key}]}) => {
      if (claims.has(key)) return {count:0};
      claims.add(key);
      return {count:1};
    },
    deleteMany: async ({where}) => claims.delete(where.key)
  },
  movieVideo: {
    createMany: async ({data}) => {rows.push(...data);return {count:data.length}},
    findMany: async ({orderBy}) => orderBy
      ? rows.slice().sort((a,b)=>b.createdAt-a.createdAt).map(v => ({...v,movie:films.find(f=>f.id===v.movieId)}))
      : rows
  }
};
const mock = {
  './prisma': {prisma},
  './markdown': {youtubeVideoId: url => url.split('v=')[1]},
  './imageQuality': {}
};
let down = false;
const video = (key, age) => ({key, type:'Trailer', official:true, site:'YouTube',published_at:new Date(Date.now()-age*86400000).toISOString()});
async function fetchMock(url) {
  if (down) throw new Error('offline');
  const id = Number(url.match(/movie\/(\d+)\/videos/)?.[1]);
  return {ok:true, json:async()=>({results:id ? [
    video('1234567890'+id, id), video('old4567890'+id, 60),
    {...video('xxx4567890'+id,0),official:false},
    {...video('yyy4567890'+id,0),type:'Teaser'},
    video('zzz4567890'+id,-1)
  ]:[]})};
}
function load(file) {
  const js = ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020
  }}).outputText;
  const api = {};
  new Function('exports','require','fetch','process',js)(api,k=>mock[k],fetchMock,{env:{TMDB_READ_ACCESS_TOKEN:'test'}});
  return api;
}
const {syncTrailers,latestTrailer}=load('lib/trailerSync.ts');
const {homeTrailers}=load('lib/homeTrailers.ts');
(async()=>{
  assert.equal(latestTrailer([video('12345678901',91),video('bad',1)],Date.now()),undefined);
  const batch=await Promise.all([syncTrailers(),syncTrailers()]);
  assert.equal(batch.filter(r=>r.skipped).length,1);
  assert.equal(rows.length,4);
  claims.clear();
  assert.equal((await syncTrailers()).added,0);
  assert.deepEqual((await homeTrailers()).map(v=>v.youtubeId),['12345678901','12345678902','12345678903']);
  rows.push({...rows[3],createdAt:new Date(),url:'?v=new45678904'});
  const top=await homeTrailers();
  assert.deepEqual(top.map(v=>v.youtubeId),['new45678904','12345678901','12345678902']);
  claims.clear();
  down=true;
  await assert.rejects(syncTrailers());
  assert.deepEqual(await homeTrailers(),top);
  assert.equal(claims.size,0);
  console.log('Trailer import, concurrency, ranking, deduplication and recovery passed');
})();
