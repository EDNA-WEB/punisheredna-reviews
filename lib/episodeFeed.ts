import {prisma} from './prisma';
import {cache} from 'react';
export type ShowEntry={external?:boolean;profile?:boolean;tmdbId?:number;slug:string;title:string;originalTitle:string|null;poster:string|null;sn:number;ep:number;air:Date|null;seen:number;episodes:number};
export function dayStart(){
 return new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague'}).format(new Date())+'T00:00:00Z');
}
export const latestEpisodes=cache(async (user:string)=>{
 const today=dayStart();
 return prisma.$queryRaw<ShowEntry[]>`SELECT m.slug,m.title,m."originalTitle",m.poster,s.number AS sn,e.number AS ep,e."releaseDate" AS air
 FROM "WatchlistItem" l JOIN "Movie" m ON l."movieId"=m.id JOIN "Season" s ON s."movieId"=m.id JOIN "Episode" e ON e."seasonId"=s.id
 WHERE m.approved AND m."contentType"='Seriál' AND l."userId"=${user} AND s.number>0
 AND e."releaseDate">=greatest(date_trunc('day',l."createdAt"),${today}::timestamp-interval '6 days') AND e."releaseDate"<${today}::timestamp+interval '1 day'
 AND NOT EXISTS(SELECT 1 FROM "WatchedEpisode" w WHERE w."userId"=${user} AND w."episodeId"=e.id)
 ORDER BY air DESC,m.title,e.number LIMIT 50`;
});
export async function inProgress(user:string){
 return prisma.$queryRaw<ShowEntry[]>`
 WITH shows AS (
 SELECT m.id,m.title,m.slug,m."originalTitle",m.poster,max(w."watchedAt") recent
 FROM "WatchedEpisode" w JOIN "Episode" e ON w."episodeId"=e.id JOIN "Season" s ON s.id=e."seasonId" JOIN "Movie" m ON m.id=s."movieId"
 WHERE w."userId"=${user} AND m.approved AND m."contentType"='Seriál' AND s.number>0 GROUP BY m.id)
 SELECT a.*,n.* FROM shows a CROSS JOIN LATERAL (
 SELECT * FROM (SELECT s.number sn,e.number ep,e."releaseDate" air,w.id watched,count(*) OVER()::int episodes,count(w.id) OVER()::int seen
 FROM "Season" s JOIN "Episode" e ON e."seasonId"=s.id LEFT JOIN "WatchedEpisode" w ON w."episodeId"=e.id AND w."userId"=${user}
 WHERE s."movieId"=a.id AND s.number>0 AND s.released AND (e."releaseDate" IS NULL OR e."releaseDate"<=now())) candidates
 WHERE watched IS NULL ORDER BY sn,ep LIMIT 1) n
 ORDER BY a.recent DESC LIMIT 20`;
}
export async function calendar(){
 const today=dayStart();
 return prisma.$queryRaw<ShowEntry[]>`
 SELECT m.slug,m.title,m."originalTitle",m.poster,s.number sn,e.number ep,e."releaseDate" air
 FROM "Movie" m JOIN "Season" s ON m.id=s."movieId" JOIN "Episode" e ON e."seasonId"=s.id
 WHERE m.approved AND m."contentType"='Seriál' AND s.number>0 AND e."releaseDate">=${today}::timestamp-interval '7 days' AND e."releaseDate"<${today}::timestamp+interval '31 days'
 ORDER BY air,m."tmdbPopularity" DESC NULLS LAST,m.title,s.number,e.number`;
}
