import {prisma} from './prisma';
import {ready} from './englishNews';
import type {EnglishCard} from './editionCards';

export async function publicEnglishIds(){
 await ready();
 const rows=await prisma.$queryRaw<{id:string}[]>`SELECT e.id FROM "EnglishNews" e JOIN "NewsPost" n ON e.id=n.id
 WHERE e.published IS NOT NULL AND e.slug IS NOT NULL AND NOT n."isDraft" AND coalesce(n."publishAt",n."createdAt")<=${new Date()}`;
 return rows.map(r=>r.id);
}
export async function publishedEditions(slugs:string[],includeBody=false){
 const unique=Array.from(new Set(slugs.filter(Boolean)));
 if(!unique.length)return [];
 await ready();
 return prisma.$queryRaw<EnglishCard[]>`
 SELECT n.slug AS cs,e.slug,e.published->>'title' AS title,e.published->>'summary' AS summary,
 CASE WHEN ${includeBody} THEN e.published->>'body' ELSE '' END AS body
 FROM "NewsPost" n JOIN "EnglishNews" e ON e.id=n.id
 WHERE n.slug=ANY(${unique}::text[]) AND NOT n."isDraft" AND (n."publishAt" IS NULL OR n."publishAt"<=${new Date()})
 AND e.published IS NOT NULL AND e.slug IS NOT NULL`;
}
