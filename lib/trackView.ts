import {engage,type Signal} from './engagement';
import {parseConsentCookie} from './privacyDefaults';
import {networkKey,ownerNetwork} from './ownerNetwork';
import {hitSharedLimit} from './sharedRateLimit';
import { createHmac } from 'node:crypto';
import { headers, cookies } from 'next/headers';
import { prisma } from './prisma';
import { isExcludedIp } from './visitorAnalytics';
import { isBot } from './visitorUserAgent';

export const ownerId = 'cmtfl2lnr0000a4d4n8294yx4';
const key = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
const digest = (value:string) => createHmac('sha256',key!).update(value).digest('hex');
async function address() {
  const h=await headers();
  return (h.get('x-vercel-forwarded-for') || h.get('x-forwarded-for') || h.get('x-real-ip') || '').split(',')[0].trim();
}

export async function rememberOwnerNetwork() {
  const ip=await address();
  if (!ip || !key) return;
  const name=networkKey(ip);
  const resetAt=new Date(Date.now()+30*86400000);
  await prisma.rateLimitBucket.upsert({where:{key:name},create:{key:name,resetAt},update:{resetAt}});
}

export async function articleRead(type:'blog'|'news', id:string, viewer?:string,data?:Signal) {
  const where={targetType:type,targetId:id};
  if(viewer===ownerId) {
    await rememberOwnerNetwork().catch(()=>{});
    return prisma.articleView.count({where:{...where,id:{startsWith:'read2-'}}});
  }
  const h=await headers();
  const ua=h.get('user-agent') || '';
  if(!key || !ua || isBot(ua) || (await cookies()).get('kf_no_track')?.value==='1') return;
  const ip=await address();
  if(!ip || isExcludedIp(ip)) return;
  const consent=parseConsentCookie((await cookies()).get('privacy_consent')?.value)?.analytics;
  if(consent===false||await ownerNetwork(ip))return;
  const uuid=(v:unknown)=>typeof v==='string'&&/^[a-f0-9-]{36}$/i.test(v);
  const detailed=consent===true&&data&&uuid(data.event)&&uuid(data.browserId);
  const article=type+':'+id;
  const eventId=detailed?digest(JSON.stringify(['event',article,data.event,data.browserId])):'';
  const reader=detailed?digest('browser:'+data.browserId):'';
  if(data?.tick){
    if(detailed)await engage(article,eventId,reader,data,ua,h);
    return;
  }
  if(detailed&&!await hitSharedLimit('aud-open:'+digest(ip+ua),60000,90))return;
  const exists=type==='news'
    ? await prisma.newsPost.findFirst({where:{id,isDraft:false,OR:[{publishAt:null},{publishAt:{lte:new Date()}}]},select:{id:true}})
    : await prisma.blogPost.findFirst({where:{id,isDraft:false,published:true},select:{id:true}});
  if(!exists) return;
  const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
  const identity=viewer ? ['user',viewer] : ['guest',ip,ua];
  const token=digest(JSON.stringify(['read2',type,id,day,...identity]));
  await prisma.articleView.createMany({data:[{...where,id:'read2-'+token}],skipDuplicates:true});
  if(detailed)await engage(article,eventId,reader,data,ua,h);
}
