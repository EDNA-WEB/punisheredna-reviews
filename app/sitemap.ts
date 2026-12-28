import {ready} from '@/lib/englishNews';
import {publishedNewsFilterForMember,movieVisibleFilter} from '@/lib/publishedFilter';
import type {MetadataRoute} from 'next';
import {prisma} from '@/lib/prisma';
import {siteUrl} from '@/lib/publicSite';

export const revalidate=600;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const [movies,people,news]=await Promise.all([
   prisma.movie.findMany({where:{approved:true,...movieVisibleFilter(false)},select:{slug:true},orderBy:{createdAt:'desc'}}),
   prisma.person.findMany({where:{approved:true},select:{slug:true},orderBy:{slug:'asc'}}),
   prisma.newsPost.findMany({where:publishedNewsFilterForMember(false),select:{slug:true},orderBy:{createdAt:'desc'}})
 ]);
 const routes=['/','/novinky','/redakce','/provozovatel','/kino','/rebricky','/filmy','/serialy','/trailery','/box-office','/box-office/usa'];
 const links=(prefix:string,rows:{slug:string}[])=>rows.filter(r=>r.slug).map(r=>prefix+encodeURIComponent(r.slug));
 const en=await ready().then(()=>prisma.$queryRaw<{slug:string}[]>`SELECT e.slug FROM "EnglishNews" e JOIN "NewsPost" n ON n.id=e.id WHERE NOT n."isDraft" AND coalesce(n."publishAt",n."createdAt")<=${new Date(Date.now()-36000000)} AND e.published IS NOT NULL`).catch(()=>[]);
 return [...routes,'/en','/en/movies','/en/tv',...links('/en/news/',en),...links('/news/',news),...links('/movie/',movies),...links('/osobnost/',people)].map(path=>({url:siteUrl+path}));
}
