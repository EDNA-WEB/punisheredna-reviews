const assert=require('node:assert/strict');
const ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(require('node:fs').readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const {blank,picture,serialize,splitBlocks,templates,plainBlocks}=require('../lib/editorBlocks.ts');
const {mdToHtml}=require('../lib/markdown.ts');
const gallery=blank('gallery');
gallery.images=[{...picture('https://example.test/a.jpg'),ratio:'16/9',alt:'"><script>',rights:'Studio'},picture('javascript:alert(1)')];
const blocks=[blank('text','**A**'),blank('text','B'),blank('table','A;B\nC;D'),blank('chart','A;1,5\nB;-3'),gallery,blank('quote','<svg>')];
const raw=serialize(blocks);
const html=mdToHtml(raw);
for(const value of ['<strong>A</strong>','<td>D</td>','width:50%','16/9','© Studio','&lt;svg&gt;'])assert.ok(html.includes(value),value);
assert.doesNotMatch(html,/javascript:|<script>|\[\[kf:/);
assert.doesNotMatch(plainBlocks(raw),/\[\[kf:|https:/);
assert.deepEqual(splitBlocks(raw).map(b=>b.kind),blocks.map(b=>b.kind));
for(const fn of Object.values(templates))assert.doesNotMatch(mdToHtml(serialize(fn())),/\[\[kf:/);
const legacy='## Titulek\n\n**Text**\n\n- A\n- B';
assert.equal(mdToHtml(serialize(splitBlocks(legacy))),mdToHtml(legacy));
console.log('Editorial blocks OK');

const {parseStory}=require('../lib/storyImport.ts');
const rawStory=JSON.stringify({title:'Festival',isDraft:false,authorId:'other',blocks:[
 {kind:'podium',text:'Film;Director;5;/film/example;1\nTwo;D;4\nThree;D;3',images:['a.jpg','b.jpg','c.jpg']},
 {kind:'metric',text:'12 M'}, {kind:'chart',text:'A;20\nB;12'}]});
assert.throws(()=>parseStory(rawStory));
const story=parseStory(rawStory,n=>'https://example.test/'+n);
assert.equal(story.coverImage,'https://example.test/a.jpg');
assert.equal(story.authorId,undefined);
assert.equal(story.isDraft,undefined);
assert.match(mdToHtml(story.body),/★★★★★/);
assert.match(mdToHtml(story.body),/href="\/film\/example"/);
assert.equal(parseStory(JSON.stringify(story)).body,story.body);
const md=parseStory('---\ntags: a, b\n---\n# Festival\n\nText\n\n![A](a.jpg) | Popis | Zdroj | Studio',n=>'https://example.test/'+n);
assert.equal(md.title,'Festival');
assert.deepEqual(md.tags,['a','b']);
assert.match(mdToHtml(md.body),/© Studio/);
assert.throws(()=>parseStory('{"title":"Test","blocks":[{"kind":"bad"}]}'));
console.log('Story import OK');

async function testDrafts(){
 const Module=require('node:module');
 const load=Module._load;
 let user=null,record,versions=0;
 const db={newsPost:{
   create:({data})=>record={...data,id:'d'},
   findFirst:({where})=>Object.entries(where).every(([k,v])=>record[k]===v)?record:null,
   updateMany:({data})=>{record={...record,...data};return {count:1}}
 },articleRevision:{create:()=>versions++},$transaction:fn=>fn(db)};
 Module._load=function(name,...args){
   if(name==='@/lib/adminAuth')return {getSessionOrMobile:async()=>({user})};
   if(name==='@/lib/prisma')return {prisma:db};
   if(name==='@/lib/slugify')return {slugify:()=> 'news'};
   if(name==='@/lib/edition')return require('../lib/edition');
   if(name==='@/lib/englishNews')return {ready:async()=>{},saveEN:async()=>{}};
   return load.call(this,name,...args);
 };
 const route=require('../app/api/admin/news/drafts/route.ts');
 Module._load=load;
 const send=method=>route[method](new Request('https://example.test/drafts?id=d',{method,body:JSON.stringify({...story,isDraft:false,publishAt:'2020-01-01',authorId:'other'})}));
 assert.equal((await send('POST')).status,403);
 user={id:'a',isEditor:true};
 assert.equal((await send('POST')).status,201);
 assert.equal(record.isDraft,true);
 assert.equal(record.publishAt,null);
 assert.equal(record.authorId,'a');
 user.id='b';
 assert.equal((await send('PUT')).status,409);
 user.id='a';
 assert.equal((await send('PUT')).status,200);
 record.isDraft=false;
 user.role='ADMIN';
 assert.equal((await send('PUT')).status,409);
 assert.equal(versions,1);
 console.log('Draft permissions OK');
}
testDrafts().catch(e=>{console.error(e);process.exitCode=1});
