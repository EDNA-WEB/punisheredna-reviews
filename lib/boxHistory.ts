import {prisma} from './prisma';
import {history as initial} from '@/app/box-preview/history';
import {unstable_cache} from 'next/cache';

type Week=typeof initial[number];
const source='https://raw.githubusercontent.com/EDNA-WEB/bot/main/data.json';
function parse(raw:any):Week|null{
 const end=raw?.weekend?.end?.slice(0,10);
 if(!end||!/^\d{4}-\d{2}-\d{2}$/.test(end)||!Number.isFinite(Date.parse(end))||Date.parse(end)>Date.now()+86400000||!Array.isArray(raw.items))return null;
 const items=raw.items.slice(0,10).map((m:any)=>({title:m.title,g:m.weekendGross,total:m.totalGross,w:m.weeks}));
 if(new Set(items.map((m:Week['items'][number])=>m.title)).size!==10||items.length!==10)return null;
 if(!items.every((m:Week['items'][number],i:number)=>typeof m.title==='string'&&m.title.trim()&&Number.isFinite(m.g)&&m.g>0&&Number.isFinite(m.total)&&m.total>=m.g&&Number.isInteger(m.w)&&m.w>0&&(!i||m.g<=items[i-1].g)))return null;
 return {end,items};
}
async function init(){
 await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "KfWeekend" (ending text PRIMARY KEY, films jsonb NOT NULL, updated timestamptz NOT NULL DEFAULT now())`;
}
export const refreshWeekend=unstable_cache(async()=>{
 const r=await fetch(source,{cache:'no-store',signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error('Box Office source '+r.status);
 const week=parse(await r.json());
 if(!week)throw Error('Invalid weekend chart');
 await init();
 await prisma.$executeRaw`INSERT INTO "KfWeekend" (ending,films) VALUES (${week.end},${JSON.stringify(week.items)}::jsonb)
 ON CONFLICT(ending) DO UPDATE SET films=excluded.films,updated=now() WHERE "KfWeekend".films IS DISTINCT FROM excluded.films`;
 return week;
},['kf-archive-1'],{revalidate:10800});
export async function boxHistory(){
 const weeks=new Map(initial.map(w=>[w.end,w]));
 const latest=await refreshWeekend().catch(e=>{console.error('[box archive]',e);return null});
 try{
  if(!latest)await init();
  const saved=await prisma.$queryRaw<Week[]>`SELECT ending AS "end",films AS items FROM "KfWeekend" ORDER BY ending DESC LIMIT 52`;
  for(const w of saved)weeks.set(w.end,w);
 }catch(e){console.error('[box archive db]',e)}
 if(latest&&!weeks.has(latest.end))weeks.set(latest.end,latest);
 return Array.from(weeks.values()).sort((a,b)=>b.end.localeCompare(a.end)).slice(0,52);
}
