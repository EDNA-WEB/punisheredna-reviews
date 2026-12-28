import {prisma} from './prisma';
import {dimensions,type Trail} from './audienceSource';
import {parseUserAgent} from './visitorUserAgent';

let ready:Promise<void>|undefined;
async function setup(){
  try{await prisma.$queryRaw`SELECT 1 FROM "ArticleEngagement" LIMIT 0`;return}catch(error){
    if((error as any)?.meta?.code!=='42P01')throw error;
  }
  await prisma.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(5182709)`;
    await tx.$executeRaw`CREATE TABLE IF NOT EXISTS "ArticleEngagement" (
 "id" TEXT PRIMARY KEY, "article" TEXT NOT NULL, "reader" TEXT NOT NULL,
 "dims" JSONB NOT NULL, "opened" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "seen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "seconds" INTEGER NOT NULL DEFAULT 0, "depth" INTEGER NOT NULL DEFAULT 0, "active" BOOLEAN NOT NULL DEFAULT true
)`;
    await tx.$executeRaw`CREATE INDEX IF NOT EXISTS "ArticleEngagement_opened_idx" ON "ArticleEngagement"("opened")`;
    await tx.$executeRaw`CREATE INDEX IF NOT EXISTS "ArticleEngagement_article_opened_idx" ON "ArticleEngagement"("article","opened")`;
  });
}
export function prepareAudience(){
 return ready??=setup().catch(e=>{ready=undefined;throw e});
}
export type Signal={language?:string;event:string;browserId?:string;returning?:boolean;trail?:Trail;seconds?:number;depth?:number;active?:boolean;tick?:boolean};
const cap=(value:unknown,max:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(max,Math.floor(value))):0;
export async function engage(article:string,id:string,reader:string,data:Signal,ua:string,h:Headers){
 await prepareAudience();
 const seconds=cap(data.seconds,14400),depth=cap(data.depth,100),active=data.active!==false;
 if(data.tick){
   await prisma.$executeRaw`UPDATE "ArticleEngagement" SET "seen"=CURRENT_TIMESTAMP,"active"=${active},
     "seconds"=GREATEST("seconds",LEAST(${seconds}::int,EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP-"opened"))::int+2)),
     "depth"=GREATEST("depth",${depth}::int)
     WHERE "id"=${id} AND "article"=${article}`;
   return;
 }
 const country=h.get('x-vercel-ip-country')||'';
 const dims=JSON.stringify({...dimensions(data.trail),language:data.language==="en"?"English":"Čeština",audience:data.returning===true?'Vracející se':'Noví',...parseUserAgent(ua,{mobile:h.get('sec-ch-ua-mobile')}),country:/^[A-Z]{2}$/.test(country)?country:''});
 await prisma.$executeRaw`INSERT INTO "ArticleEngagement" ("id","article","reader","dims","depth")
 VALUES (${id},${article},${reader},${dims}::jsonb,${depth}::int) ON CONFLICT ("id") DO NOTHING`;
}

export async function maintainAudience(ownerId:string){
 await prepareAudience();
 await prisma.$executeRaw`DELETE FROM "ArticleEngagement" WHERE opened<now()-interval '90 days'`;
 const spikes=await prisma.$queryRaw<{article:string;recent:number}[]>`
 SELECT "targetType"||':'||"targetId" AS article, count(*) FILTER(WHERE "createdAt">=now()-interval '1 hour')::int AS recent
 FROM "ArticleView" WHERE id LIKE 'read2-%' AND "createdAt">=now()-interval '7 hours'
 GROUP BY "targetType","targetId"
 HAVING count(*) FILTER(WHERE "createdAt">=now()-interval '1 hour')>=20
 AND count(*) FILTER(WHERE "createdAt">=now()-interval '1 hour')*2>=count(*) FILTER(WHERE "createdAt"<now()-interval '1 hour')
 ORDER BY recent DESC LIMIT 10`;
 for(const row of spikes){
   const [kind,key]=row.article.split(':');
   const item=kind==='news'?await prisma.newsPost.findUnique({where:{id:key},select:{title:true}}):await prisma.blogPost.findUnique({where:{id:key},select:{title:true}});
   if(!item)continue;
   const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
   const id='audience-'+day+'-'+row.article;
   await prisma.notification.upsert({where:{id},update:{},create:{id,userId:ownerId,type:'analytics',actorName:'KrálFilmu',text:'Růst čtenosti · '+item.title+' · '+row.recent+' čtení za hodinu',link:'/admin/analytics?article='+encodeURIComponent(row.article)}});
 }
}
