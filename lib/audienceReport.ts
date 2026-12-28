import {prisma} from './prisma';
import {prepareAudience} from './engagement';
import {ownerId} from './trackView';
import {getServerSession} from 'next-auth';
import {authOptions} from './auth';

export async function audienceOwner(){
 const user=(await getServerSession(authOptions))?.user as any;
 return user?.role==='ADMIN'&&user.id===ownerId;
}
type Metrics={name:string;kind:string;views:number;readers:number;live:number;seconds:number;d25:number;d50:number;d75:number;d100:number;returning_count:number};
export async function audienceReport(days:number,article:string,filter:string){
 const since=new Date(Date.now()-days*86400000);
 const [news,blog,reads,legacy,allTime,dayViews]=await Promise.all([
   prisma.newsPost.findMany({where:{isDraft:false,OR:[{publishAt:null},{publishAt:{lte:new Date()}}]},select:{id:true,title:true,slug:true,author:{select:{name:true,id:true}}},orderBy:{createdAt:'desc'}}),
   prisma.blogPost.findMany({where:{published:true,isDraft:false},select:{id:true,title:true,author:{select:{name:true,id:true}}},orderBy:{createdAt:'desc'}}),
   prisma.$queryRaw<{article:string;total:number;period:number}[]>`
     SELECT "targetType"||':'||"targetId" AS article,count(*)::int AS total,
     count(*) FILTER(WHERE "createdAt">=${since})::int AS period
     FROM "ArticleView" WHERE id LIKE 'read2-%' GROUP BY "targetType","targetId"`,
   prisma.articleView.count({where:{NOT:{id:{startsWith:'read2-'}}}}),
   prisma.articleView.count(),
   prisma.articleView.count({where:{createdAt:{gte:new Date(Date.now()-86400000)}}})
 ]);
 const counts=new Map(reads.map(r=>[r.article,r]));
 const items=[...news.map(n=>({key:'news:'+n.id,title:n.title,path:'/news/'+n.slug,author:n.author})),...blog.map(b=>({key:'blog:'+b.id,title:b.title,path:'/blog/'+b.id,author:b.author}))].map(i=>({...i,total:counts.get(i.key)?.total||0,period:counts.get(i.key)?.period||0}));
 const part=days===1?'hour':'day';
 let groups:Metrics[]=[],sources:Metrics[]=[],unavailable=false;
 try{
   await prepareAudience();
   [groups,sources]=await Promise.all([
    prisma.$queryRaw<Metrics[]>`
    WITH base AS (
      SELECT e.*,coalesce(n."authorId",b."authorId") AS writer,
        to_char(date_trunc(${part}::text,e.opened AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Prague'),'YYYY-MM-DD HH24:MI') AS bucket
      FROM "ArticleEngagement" e
      LEFT JOIN "NewsPost" n ON e.article='news:'||n.id
      LEFT JOIN "BlogPost" b ON e.article='blog:'||b.id
      WHERE e.opened>=${since} AND (${article}::text='' OR article=${article})
        AND (${filter}::text='' OR dims->>'channel'=${filter})
    )
    SELECT CASE WHEN grouping(article)=0 THEN 'article' WHEN grouping(bucket)=0 THEN 'time' WHEN grouping(writer)=0 THEN 'author' ELSE 'all' END AS kind,
     coalesce(article,bucket,writer,'') AS name,
     count(*)::int AS views,count(distinct reader)::int AS readers,
     count(distinct reader) FILTER(WHERE dims->>'audience'='Vracející se')::int AS returning_count,
     count(distinct reader) FILTER(WHERE active AND seen >=now()-interval '45 seconds')::int AS live,
     round(avg(seconds))::int AS seconds,
     count(*) FILTER(WHERE depth>=25)::int AS d25,count(*) FILTER(WHERE depth>=50)::int AS d50,
     count(*) FILTER(WHERE depth>=75)::int AS d75,count(*) FILTER(WHERE depth>=100)::int AS d100
     FROM base GROUP BY GROUPING SETS ((),(article),(bucket),(writer))`,
    prisma.$queryRaw<Metrics[]>`
     WITH metrics AS (
       SELECT d.key AS kind,d.value AS name,count(*)::int AS views,count(distinct reader)::int AS readers,
        round(avg(seconds))::int AS seconds,count(*) FILTER(WHERE depth>=100)::int AS d100
       FROM "ArticleEngagement" e CROSS JOIN LATERAL jsonb_each_text(e.dims) d
       WHERE e.opened>=${since} AND (${article}::text='' OR e.article=${article})
         AND (d.key='channel' OR ${filter}::text='' OR e.dims->>'channel'=${filter})
         AND d.key<>'audience' AND d.value IS NOT NULL AND d.value<>''
       GROUP BY d.key,d.value
     ) SELECT * FROM (SELECT *,row_number() OVER(PARTITION BY kind ORDER BY views DESC,name)::int AS pos FROM metrics) ranked WHERE pos<=100 ORDER BY kind,pos`
   ]);
 }catch{unavailable=true}
 return {items,groups,sources,legacy,allTime,dayViews,unavailable,at:Date.now()};
}
export type AudienceReport=Awaited<ReturnType<typeof audienceReport>>;
