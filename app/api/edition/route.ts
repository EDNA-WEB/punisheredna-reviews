import {prisma} from '@/lib/prisma';
import {ready} from '@/lib/englishNews';
export async function GET(req:Request){
 const cs=new URL(req.url).searchParams.get('slug')||'';
 if(!cs||cs.length>300)return Response.json({});
 await ready();
 const [row]=await prisma.$queryRaw<{slug:string}[]>`SELECT e.slug FROM "EnglishNews" e JOIN "NewsPost" n ON n.id=e.id WHERE n.slug=${cs} AND NOT n."isDraft" AND coalesce(n."publishAt",n."createdAt")<=${new Date(Date.now()-36000000)} AND e.published IS NOT NULL`;
 return Response.json({slug:row?.slug||''});
}
