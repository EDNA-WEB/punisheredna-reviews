const assert=require('node:assert/strict'),ts=require('typescript'),fs=require('fs');
const src=fs.readFileSync('lib/bulkQuota.ts','utf8');
const out=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
let stamp='2026-12-29',hour=0,chain=Promise.resolve();
const counts=new Map();
const tx={
 $queryRaw:async(sql,...args)=>sql.join('').includes('FOR UPDATE')?[{used:counts.get(args.join())||0}]:[{stamp,hour}],
 $executeRaw:async(sql,...args)=>{if(sql[0].startsWith('UPDATE')){const [n,...key]=args;counts.set(key.join(),(counts.get(key.join())||0)+n)}}
};
const prisma={$transaction:cb=>{const task=chain.then(()=>cb(tx));chain=task.catch(()=>{});return task}};
const api={};
new Function('require','exports',out)(()=>({prisma}),api);
(async()=>{
 for(const [kind,max] of [['tv',50],['movie',200]]){
  let sum=0;
  for(hour=0;hour<24;hour++){
   await api.bulkWrite(kind,async()=>0);
   const writes=await Promise.all(Array.from({length:5},()=>api.bulkWrite(kind,async(_,room)=>Math.min(room,3))));
   sum+=writes.reduce((a,b)=>a+b,0);
   assert.equal(sum,Math.ceil(max*Math.min(hour+1,22)/22));
  }
  assert.equal(sum,max);
 }
 stamp='2026-12-30';hour=0;
 await assert.rejects(api.bulkWrite('tv',async(_,room)=>room+1));
 assert.equal(await api.bulkWrite('tv',async(_,room)=>room),3);
 assert.equal(await api.bulkWrite('movie',async(_,room)=>room),10);
 console.log('Daily quota simulation passed');
})().catch(err=>{console.error(err);process.exitCode=1});
