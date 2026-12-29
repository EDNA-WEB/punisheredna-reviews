import {prisma} from './prisma';

export type Kind='movie'|'tv';
export const targets={movie:200,tv:50};

export function allowance(kind:Kind,hour:number,used:number){
 // Reach the target by 21:00, with two more hours for delayed cron runs.
 return Math.max(0,Math.ceil(targets[kind]*Math.min(22,hour+1)/22)-used);
}
export async function setupQuota(){
 await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "KfBulkDay" (
   stamp date NOT NULL, kind text NOT NULL, used integer NOT NULL DEFAULT 0,
   PRIMARY KEY(stamp,kind))`;
}
type Clock={stamp:string,hour:number,used:number};
export async function progress(kind:Kind){
 const [row]=await prisma.$queryRaw<Clock[]>`
 SELECT localtime_now::date::text AS stamp,extract(hour FROM localtime_now)::int AS hour,
 COALESCE(d.used,0) AS used FROM (SELECT now() AT TIME ZONE 'Europe/Prague' AS localtime_now) t
 LEFT JOIN "KfBulkDay" d ON d.stamp=localtime_now::date AND d.kind=${kind}`;
 return {...row,left:allowance(kind,row.hour,row.used)};
}

type Tx=Pick<typeof prisma,'movie'>;
export async function bulkWrite(kind:Kind,save:(tx:Tx,room:number)=>Promise<number>){
 return prisma.$transaction(async tx=>{
  const [clock]=await tx.$queryRaw<Clock[]>`SELECT t::date::text AS stamp,extract(hour FROM t)::int AS hour
   FROM (SELECT now() AT TIME ZONE 'Europe/Prague' AS t) local_clock`;
  await tx.$executeRaw`INSERT INTO "KfBulkDay"(stamp,kind) VALUES(${clock.stamp}::date,${kind}) ON CONFLICT DO NOTHING`;
  const [row]=await tx.$queryRaw<{used:number}[]>`SELECT used FROM "KfBulkDay"
   WHERE stamp=${clock.stamp}::date AND kind=${kind} FOR UPDATE`;
  const room=allowance(kind,clock.hour,row.used);
  if(!room)return 0;
  const count=await save(tx,room);
  if(!Number.isInteger(count)||count<0||count>room)throw Error('Invalid bulk count');
  if(count)await tx.$executeRaw`UPDATE "KfBulkDay" SET used=used+${count}::int WHERE stamp=${clock.stamp}::date AND kind=${kind}`;
  return count;
 });
}
