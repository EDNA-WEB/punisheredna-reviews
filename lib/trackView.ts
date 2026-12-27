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
const networkKey=(ip:string)=>'article-exclude:'+digest('owner-ip:'+ip);

export async function rememberOwnerNetwork() {
  const ip=await address();
  if (!ip || !key) return;
  const name=networkKey(ip);
  const resetAt=new Date(Date.now()+30*86400000);
  await prisma.rateLimitBucket.upsert({where:{key:name},create:{key:name,resetAt},update:{resetAt}});
}

export async function articleRead(type:'blog'|'news', id:string, viewer?:string) {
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
  const ignored=await prisma.rateLimitBucket.findUnique({where:{key:networkKey(ip)},select:{resetAt:true}});
  if(ignored && ignored.resetAt>new Date()) return;
  const exists=type==='news'
    ? await prisma.newsPost.findFirst({where:{id,isDraft:false,OR:[{publishAt:null},{publishAt:{lte:new Date()}}]},select:{id:true}})
    : await prisma.blogPost.findFirst({where:{id,isDraft:false,published:true},select:{id:true}});
  if(!exists) return;
  const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
  const identity=viewer ? ['user',viewer] : ['guest',ip,ua];
  const token=digest(JSON.stringify(['read2',type,id,day,...identity]));
  await prisma.articleView.createMany({data:[{...where,id:'read2-'+token}],skipDuplicates:true});
}
