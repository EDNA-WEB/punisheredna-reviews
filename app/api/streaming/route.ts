import {getServerSession} from 'next-auth';
import {unstable_cache} from 'next/cache';
import {authOptions} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {offers,streamingList} from '@/lib/streams';
import {regionOf,services} from '@/lib/streamOffers';
import {operationalTables} from '@/lib/jobHealth';

const list=unstable_cache(streamingList,['kf-stream-v1'],{revalidate:1800});
function reply(data:unknown,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})}
async function reader(){return ((await getServerSession(authOptions))?.user as {id?:string}|undefined)?.id}
function find(slug:string){
 return prisma.movie.findFirst({where:{slug,approved:true},select:{id:true,tmdbId:true,contentType:true}});
}
export async function GET(req:Request){
 const q=new URL(req.url).searchParams;
 const region=regionOf(q.get('region')||req.headers.get('x-vercel-ip-country'));
 const slug=q.get('slug');
 try{
  if(slug){
   const movie=await find(slug);
   if(!movie?.tmdbId)return reply({},404);
   return reply(await offers(movie,region,await reader()));
  }
  const service=Number(q.get('service')??-1);
  if(!Number.isInteger(service)||service< -1||service>=services.length)return reply({},400);
  return reply({region,cards:await list(region,service,q.get('lang')==='en')});
 }catch(e){console.error('[streaming]',e);return reply({},503)}
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('origin')!==new URL(req.url).origin)return reply({},403);
 const user=await reader();
 if(!user)return reply({},401);
 const body=await req.json().catch(()=>null);
 if(typeof body?.slug!=='string'||typeof body.region!=='string'||regionOf(body.region)!==body.region||typeof body.follow!=='boolean')return reply({},400);
 const movie=await find(body.slug);
 if(!movie?.tmdbId)return reply({},404);
 const region=body.region;
 await operationalTables();
 if(body.follow){
  await offers(movie,region,user);
  await prisma.$executeRaw`INSERT INTO "KfFollow"(reader,movie,region) VALUES (${user},${movie.id},${region}) ON CONFLICT DO NOTHING`;
 }else await prisma.$executeRaw`DELETE FROM "KfFollow" WHERE reader=${user} AND movie=${movie.id} AND region=${region}`;
 return reply({following:body.follow});
}
