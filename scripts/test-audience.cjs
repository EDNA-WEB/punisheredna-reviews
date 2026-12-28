// npm install --prefix node_modules/kf-analytics-tests @electric-sql/pglite
const {PGlite}=require('../node_modules/kf-analytics-tests/node_modules/@electric-sql/pglite');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const {advance,dimensions}=require('../lib/audienceSource.ts');
const base='https://www.kralfilmu.cz/';
const first=advance(base,'https://www.csfd.cz/uzivatel/123/',null,'',1000);
const internal=advance(base+'news/test','',first,'Titulka',3000);
assert.equal(dimensions(internal).channel,'ČSFD');
assert.equal(dimensions(internal).via,'Titulka');
assert.equal(JSON.stringify(internal).includes('123/'),false);
assert.equal(dimensions(advance(base,'',first,'',1900000)).channel,'Přímá / neznámá');
const tagged=advance(base+'news/test?utm_source=csfd&utm_content=denicek','',null,'',5000);
assert.equal(dimensions(tagged).content,'denicek');
assert.equal(dimensions(advance(base,'https://www.google.com/',null,'',5000)).channel,'Google (nerozlišeno)');
assert.equal(dimensions(advance(base,'https://notcsfd.cz/',null,'',5000)).channel,'Odkaz z webu');
const db=new PGlite();
const sql=async(strings,...args)=>{
 const query=strings.reduce((a,b,i)=>a+'$'+i+b);
 try{return (await db.query(query,args)).rows}
 catch(e){if(e.code==='42P01')e.meta={code:e.code};else console.error(e.message,query);throw e}
};
const notices=new Map();
const prisma={$queryRaw:sql,$executeRaw:sql,$transaction:fn=>fn(prisma),
 newsPost:{findMany:async()=>[{id:'test',author:{id:'writer',name:'A'},slug:'test',title:'Example'}],findUnique:async()=>({title:'Example'})},
 blogPost:{findMany:async()=>[]},articleView:{count:async()=>0},notification:{upsert:({create})=>notices.set(create.id,create)}};
const Module=require('node:module');
const load=Module._load;
Module._load=function(name,...args){
 if(name==='./prisma')return {prisma};
 if(['./trackView','./auth','next-auth'].includes(name))return {};
 return load.call(this,name,...args);
};
const {engage,maintainAudience}=require('../lib/engagement.ts');
const {audienceReport}=require('../lib/audienceReport.ts');
Module._load=load;
(async()=>{
 await db.exec(`CREATE TABLE "ArticleView"(id text,"targetType" text,"targetId" text,"createdAt" timestamp default now());
 CREATE TABLE "NewsPost"(id text,"authorId" text);
 CREATE TABLE "BlogPost"(id text,"authorId" text);
 INSERT INTO "NewsPost" VALUES ('test','writer');
 INSERT INTO "ArticleView" SELECT 'read2-'||i,'news','test',now() FROM generate_series(1,20) i;
 INSERT INTO "ArticleView" VALUES ('old','news','test',now());`);
 const send=(id,reader,data)=>engage('news:test',id,reader,data,'Mozilla/5.0 (Android; Mobile) Chrome/121.0',new Headers({'x-vercel-ip-country':'SK'}));
 await send('1','a',{trail:internal});
 await send('1','a',{trail:internal});
 await send('2','a',{trail:tagged,returning:true});
 await send('3','b',{trail:internal});
 await send('1','a',{tick:true,depth:100,seconds:30,active:false});
 await send('1','a',{tick:true,depth:20,seconds:1,active:false});
 const report=await audienceReport(7,'','');
 assert.equal(report.unavailable,false);
 const total=report.groups.find(r=>r.kind==='all');
 assert.deepEqual([total.views,total.readers,total.returning_count,total.live,total.d100],[3,2,1,2,1]);
 assert.equal(report.items[0].total,20);
 assert.equal(report.groups.find(r=>r.kind==='author').name,'writer');
 assert.equal(report.sources.find(r=>r.kind==='country').name,'SK');
 assert.equal((await audienceReport(1,'news:test','ČSFD')).groups.find(r=>r.kind==='all').views,2);
 await maintainAudience('owner');
 await maintainAudience('owner');
 assert.equal(notices.size,1);
 console.log('Attribution, duplicates, returns, engagement, alerts, SQL report OK');
 await db.close();
})().catch(err=>{console.error(err);process.exit(1)});
