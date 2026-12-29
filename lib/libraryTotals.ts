import {prisma} from './prisma';
export async function libraryTotals(){
 const [counts]=await prisma.$queryRaw<{movies:number;shows:number;seasons:number;episodes:number}[]>`
 SELECT count(*) FILTER(WHERE "contentType"='Film')::int movies,count(*) FILTER(WHERE "contentType"='Seriál')::int shows,
 (SELECT count(*)::int FROM "Season" s JOIN "Movie" x ON x.id=s."movieId" WHERE x.approved AND x."contentType"='Seriál') seasons,
 (SELECT count(*)::int FROM "Episode" e JOIN "Season" s ON e."seasonId"=s.id JOIN "Movie" x ON x.id=s."movieId" WHERE x.approved AND x."contentType"='Seriál') episodes
 FROM "Movie" WHERE approved`;
 return counts;
}
