import {audienceOwner} from '@/lib/audienceReport';
import jwt from 'jsonwebtoken';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store',Vary:'Cookie'};
const reply=(body:unknown)=>Response.json(body,{headers});
const endpoint='https://oauth2.googleapis.com/token';
const date=(offset:number)=>new Date(Date.now()-offset*86400000).toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});
export async function GET(req:Request){
 if(!await audienceOwner())return new Response(null,{status:403});
 const q=new URL(req.url).searchParams;
 const path=q.get('path')||'',days=Number(q.get('days'));
 if(![1,7,30,90].includes(days)||path&&!/^\/(blog|news)\/[\p{L}\p{N}_%-]+$/u.test(path))return new Response(null,{status:400});
 const email=process.env.GSC_CLIENT_EMAIL,key=process.env.GSC_PRIVATE_KEY?.replace(/\\n/g,'\n');
 if(!email||!key)return reply({message:'Automatické načítání zatím není připojeno. Nastavte GSC_CLIENT_EMAIL a GSC_PRIVATE_KEY a účtu služby přidělte přístup ke čtení v Search Console.'});
 try{
   const assertion=jwt.sign({scope:'https://www.googleapis.com/auth/webmasters.readonly'},key,{issuer:email,algorithm:'RS256',audience:endpoint,expiresIn:'10m'});
   const auth=await fetch(endpoint,{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!auth.ok)throw Error();
   const token=(await auth.json()).access_token;
   const startDate=date(days),endDate=date(1);
   const results=await Promise.all(['web','discover','googleNews'].map(async type=>{
     const body={type,startDate,endDate,dataState:'all',dimensionFilterGroups:[{filters:[{dimension:'page',operator:path?'equals':'includingRegex',expression:path?'https://www.kralfilmu.cz'+path:'^https://www[.]kralfilmu[.]cz/(news|blog)/'}]}]};
     const res=await fetch('https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Akralfilmu.cz/searchAnalytics/query',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000)});
     if(!res.ok)return {type,error:'Chyba Google API '+res.status};
     const row=(await res.json()).rows?.[0];
     return {type,row};
   }));
   return reply({results,startDate,endDate});
 }catch{return reply({message:'Search Console se nepodařilo načíst. Zkontrolujte přístup účtu služby a dostupnost API.'})}
}
