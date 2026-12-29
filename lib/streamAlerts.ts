import {prisma} from './prisma';
import {operationalTables} from './jobHealth';
export async function streamAlerts(user:string){
 await operationalTables();
 return prisma.$queryRaw<{slug:string;title:string;originalTitle:string|null;region:string;names:string[]}[]>`
 SELECT m.slug,m.title,m."originalTitle",f.region,
 ARRAY(SELECT x->>'name' FROM jsonb_array_elements(o.offers->'items') x
 WHERE x->>'mode'='flatrate' AND (o.added->>(x->>'id'))::timestamptz>greatest(f.since,now()-interval '14 days')) AS names
 FROM "KfFollow" f JOIN "Movie" m ON f.movie=m.id
 JOIN "KfOffers" o ON o.movie=f.movie AND o.region=f.region
 WHERE f.reader=${user} AND m.approved ORDER BY names DESC,f.since DESC`;
}
