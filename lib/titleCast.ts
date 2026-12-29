import {prisma} from './prisma';

type Credit={id:number;name:string;profile_path?:string|null;character?:string;roles?:{character:string}[]};
function portrait(path?:string|null){
 return path&&/^\/[\w.-]+$/.test(path)?'https://image.tmdb.org/t/p/w185'+path:null;
}
async function request(path:string,ms:number){
 try{
  const res=await fetch('https://api.themoviedb.org/3/'+path,{
   headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},
   next:{revalidate:86400},signal:AbortSignal.timeout(ms)
  });
  if(res.ok)return await res.json();
 }catch{}
 return null;
}
async function credits(id:number,tv:boolean){
 const data=await request(tv?'tv/'+id+'/aggregate_credits':'movie/'+id+'/credits',2600);
 if(tv&&!data?.cast?.length)return (await request('tv/'+id+'/credits',1200))?.cast;
 return data?.cast;
}
export async function titleCast(id:number|null,tv:boolean,names:string[],en=false,existing?:Credit[]){
 const entries:Credit[]=id&&(tv||!existing?.length)?await credits(id,tv):[];
 const source:Credit[]=entries?.length?entries:existing||[];
 const seen=new Set<number>();
 const actors=source.filter(c=>{
  if(!c?.name||!Number.isInteger(c.id)||seen.has(c.id))return false;
  seen.add(c.id);return true;
 }).slice(0,9);
 const list:Partial<Credit>[]=actors.length?actors:names.slice(0,9).map(name=>({name}));
 if(!list.length)return [];
 const people=await prisma.person.findMany({where:{approved:true,OR:[
  {tmdbId:{in:actors.map(c=>c.id)}},{name:{in:list.map(c=>c.name!)}}
 ]},select:{tmdbId:true,photo:true,name:true,slug:true}});
 let lookups=0;
 return Promise.all(list.map(async c=>{
  const matches=people.filter(p=>p.name===c.name&&(!c.id||!p.tmdbId));
  const person=(c.id?people.find(p=>p.tmdbId===c.id):null)??(matches.length===1?matches[0]:null);
  const personId=c.id||person?.tmdbId;
  let photo=portrait(c.profile_path);
  const local=person?.photo||null;
  if(!photo&&personId&&lookups++<4){
   const data=await request('person/'+personId+'/images',1200);
   photo=portrait(data?.profiles?.[0]?.file_path);
  }
  return {name:c.name!,photo:photo||local,backup:photo&&local!==photo?local:null,
   href:person?(en?'/en/person/':'/osobnost/')+person.slug:null,
   meta:en?c.character||c.roles?.[0]?.character||null:null};
 }));
}
