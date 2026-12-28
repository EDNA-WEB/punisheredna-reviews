import type {Prisma} from '@prisma/client';
import {prisma} from './prisma';
import type {English} from './edition';
import {createHash} from 'node:crypto';
type Source={id:string;title:string;summary:string;body:string};
const digest=(n:Source)=>createHash('sha256').update(JSON.stringify([n.title,n.summary,n.body])).digest('hex');
let init:Promise<void>|undefined;
export function ready(){
 return init??=(async()=>{
 const [row]=await prisma.$queryRaw<{ok:boolean}[]>`SELECT to_regclass('"EnglishNews"') IS NOT NULL AS ok`;
 if(!row.ok)await prisma.$transaction(async tx=>{
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(5182724)`;
 await tx.$executeRaw`CREATE TABLE IF NOT EXISTS "EnglishNews" (id text PRIMARY KEY REFERENCES "NewsPost"(id) ON DELETE CASCADE, slug text UNIQUE, draft jsonb NOT NULL, published jsonb, source text NOT NULL)`;
 });
 })().catch(e=>{init=undefined;throw e});
}
export async function saveEN(tx:Pick<Prisma.TransactionClient,'$executeRaw'>,n:Source,en?:English){
 if(!en)return;
 const json=JSON.stringify(en),source=digest(n);
 await tx.$executeRaw`INSERT INTO "EnglishNews" (id,slug,draft,published,source)
 VALUES (${n.id},${en.live?en.slug:null},${json}::jsonb,${en.live?json:null}::jsonb,${source})
 ON CONFLICT(id) DO UPDATE SET draft=excluded.draft,
 source=CASE WHEN excluded.published IS NOT NULL OR "EnglishNews".draft<>excluded.draft THEN excluded.source ELSE "EnglishNews".source END,
 published=coalesce(excluded.published,"EnglishNews".published),slug=coalesce(excluded.slug,"EnglishNews".slug)`;
}
export async function editorEN(n:Source){
 await ready();
 const [row]=await prisma.$queryRaw<{draft:English;source:string;slug:string|null}[]>`SELECT draft,source,slug FROM "EnglishNews" WHERE id=${n.id}`;
 return row?{...row.draft,live:false,stale:row.source!==digest(n),publicSlug:row.slug}:undefined;
}
export async function editions(slug='',id='',limit=40,offset=0,member=false){
 await ready();
 const cutoff=new Date(Date.now()-(member?0:36000000));
 return prisma.$queryRaw<{id:string;cs:string;en:English;cover:string|null;author:string;date:Date;movie:string|null}[]>`
 SELECT n.id,n.slug AS cs,e.published AS en,n."coverImage" AS cover,u.name AS author,coalesce(n."publishAt",n."createdAt") AS date,m.slug AS movie
 FROM "EnglishNews" e JOIN "NewsPost" n ON n.id=e.id JOIN "User" u ON u.id=n."authorId" LEFT JOIN "Movie" m ON m.id=n."movieId"
 WHERE e.published IS NOT NULL AND NOT n."isDraft" AND coalesce(n."publishAt",n."createdAt")<=${cutoff}
 AND (${slug}::text='' OR e.slug=${slug}) AND (${id}::text='' OR n.id=${id})
 ORDER BY date DESC,n.id LIMIT ${limit} OFFSET ${offset}`;
}
