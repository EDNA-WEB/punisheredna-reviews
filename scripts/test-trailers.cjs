const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const films = [1,2,3,4].map(i => ({approved:true,id: String(i), tmdbId: i, title: 'Film '+i, slug: 'film-'+i}));
const show={id:'tv1',tmdbId:1,approved:true,title:'Show',slug:'show'};
let seriesEnabled=false;
const rows = [];
const claims = new Set();
const prisma = {
  $transaction: fn=>fn(prisma),
  season: {upsert: async ({create})=>{assert.equal(create.movieId,'tv1');assert.equal(create.number,3);return {id:'season3'}}},
  movie: {
    findFirst: async ({where}) => where.contentType==="Seriál" ? show : films.find(f=>f.tmdbId===where.tmdbId && f.tmdbId!==4),
    findMany: async ({where}) => where.tmdbId===null ? [] : films, count: async () => films.length,
    create: async ({data}) => {
      assert.equal(data.tmdbId,4);
      assert.equal(data.title,'Film 4');
      assert.equal(data.photos.create.length,1);
      rows.push({...data.videos.create,movieId:'4'});
    }
  },
  rateLimitBucket: {
    createMany: async ({data:[{key}]}) => {
      if (claims.has(key)) return {count:0};
      claims.add(key);
      return {count:1};
    },
    deleteMany: async ({where}) => claims.delete(where.key)
  },
  movieVideo: {
    create: async ({data}) => rows.push(data),
    findMany: async ({orderBy}) => orderBy
      ? rows.slice().sort((a,b)=>b.createdAt-a.createdAt).map(v => ({...v,movie:films.find(f=>f.id===v.movieId)||show,season:v.seasonId?{number:3}:null}))
      : rows
  }
};
const mock = {
  './prisma': {prisma},
  './slugify': {slugify: s=>s.toLowerCase()},
  './tmdb': {tmdbGetDetails:async tmdbId=>({tmdbId,title:'Film 4',year:'2027',photoUrls:['photo']})},
  './studioTrailers': {studioTrailers:async()=>[]},
  './markdown': {youtubeVideoId: url => url.split('v=')[1]},
  './imageQuality': {}
};
let down = false;
const video = (key, age) => ({key, type:'Trailer', official:true, site:'YouTube',published_at:new Date(Date.now()-age*86400000).toISOString()});
async function fetchMock(url) {
  if (down) throw new Error('offline');
  if(seriesEnabled && url.includes('/tv/1?')) return {ok:true,json:async()=>({
    vote_count:900, seasons:[{season_number:3}],videos:{results:[]}
  })};
  if(seriesEnabled && url.includes('/tv/1/season/3/videos')) return {ok:true,json:async()=>({
    results:[{...video('tv123456789',0.1),name:'Season 3 Official Trailer'}]
  })};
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
const studio = load('lib/studioTrailers.ts');
Object.assign(mock['./studioTrailers'],studio,{studioTrailers:async()=>[]});
const {parseFeed,preferCzech,variant}=studio;
const {syncTrailers,latestTrailer,matchFilm,knownSeries,trailerSeason}=load('lib/trailerSync.ts');
const {homeTrailers}=load('lib/homeTrailers.ts');
(async()=>{
  assert.equal(latestTrailer([video('12345678901',91),video('bad',1)],Date.now()),undefined);
  const entry='<entry><yt:videoId>12345678901</yt:videoId><published>'+new Date().toISOString()+'</published><title>Film 4 (2027) - Official Trailer</title></entry>';
  const [release]=parseFeed(entry, Date.now());
  assert.equal(release.title,'Film 4');
  const film={id:4,title:'Film 4',release_date:'2027-01-01'};
  assert.equal(matchFilm(release,[film]),4);
  assert.equal(matchFilm(release,[film,film]),undefined);
  assert.equal(matchFilm(release,[{...film,adult:true}]),undefined);
  assert.equal(parseFeed(entry.replace('Official','Reaction'),Date.now()).length,0);
  const make=(key, name, hours,tmdbId=1)=>({key,tmdbId,date:new Date(1000000000-hours*3600000),...variant(name,true)});
  const dubbed=make('dub','Oficiální trailer (dabing)',6);
  const subs=make('sub','Trailer (titulky)',3);
  const en=make('en','Official Trailer',0);
  const second=make('second','Official Trailer 2',0);
  assert.equal(preferCzech([dubbed,subs,en])[0].key,'dub');
  assert.equal(preferCzech([subs,en])[0].key,'sub');
  assert.equal(preferCzech([subs,second])[0].key,'second');
  assert.equal(preferCzech([make('old','Trailer (dabing)',99),en])[0].key,'en');
  assert.equal(preferCzech([make('old','Teaser Trailer (dabing)',1),en])[0].key,'en');
  assert.deepEqual(preferCzech([dubbed,en,make('other','Trailer',1,2)]).map(t=>t.key),['dub','other']);
  assert(knownSeries(500,0));
  assert(knownSeries(0,10));
  assert(!knownSeries(499,11));
  assert(!knownSeries(30,0));
  assert.equal(trailerSeason('New Show Season 3 | Official Trailer'),3);
  assert.equal(trailerSeason('2. série'),2);
  assert.equal(trailerSeason('Official Trailer 2'),0);
  const batch=await Promise.all([syncTrailers(),syncTrailers()]);
  assert.equal(batch.filter(r=>r.skipped).length,1);
  assert.equal(rows.length,4);
  claims.clear();
  assert.equal((await syncTrailers()).added,0);
  assert.deepEqual((await homeTrailers()).map(v=>v.youtubeId),['12345678901','12345678902','12345678903','12345678904']);
  rows.push({...rows[3],createdAt:new Date(),url:'?v=new45678904'});
  const top=await homeTrailers();
  assert.deepEqual(top.map(v=>v.youtubeId),['new45678904','12345678901','12345678902','12345678903']);
  claims.clear();
  down=true;
  await assert.rejects(syncTrailers());
  assert.deepEqual(await homeTrailers(),top);
  assert.equal(claims.size,0);
  down=false;
  seriesEnabled=true;
  const report=await syncTrailers();
  assert.equal(report.seriesAdded,1);
  assert.equal(rows.at(-1).movieId,'tv1');
  assert.equal(rows.at(-1).seasonId,'season3');
  assert.equal((await homeTrailers())[1].href,'/movie/show/sezona/3');
  console.log('Trailer import, concurrency, ranking, deduplication and recovery passed');
})();
