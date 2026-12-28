import {audienceOwner} from '@/lib/audienceReport';
import {prepareAudience} from '@/lib/engagement';
import {prisma} from '@/lib/prisma';
export async function GET(req:Request){
 if(!await audienceOwner())return new Response(null,{status:403});
 const article=new URL(req.url).searchParams.get('article')||'';
 if(!/^(news|blog):[\w-]{1,90}$/.test(article))return new Response(null,{status:400});
 const [targetType,targetId]=article.split(':');
 await prepareAudience();
 const since=new Date(Date.now()-90*86400000);
 const [sources,latest,count]=await Promise.all([
 prisma.$queryRaw`SELECT dims->>'channel' AS channel,dims->>'host' AS host,dims->>'content' AS placement,count(*)::int AS views
 FROM "ArticleEngagement" WHERE article=${article} AND opened>=${since} GROUP BY 1,2,3 ORDER BY views DESC,1 LIMIT 25`,
 prisma.$queryRaw`SELECT opened,seconds,depth,dims->>'channel' AS channel,dims->>'host' AS host,dims->>'via' AS via,dims->>'entry' AS entry,dims->>'country' AS country,dims->>'deviceType' AS device,dims->>'audience' AS audience,dims->>'language' AS language,dims->>'content' AS placement,dims->>'campaign' AS campaign
 FROM "ArticleEngagement" WHERE article=${article} AND opened>=${since} ORDER BY opened DESC LIMIT 5`,
 prisma.articleView.count({where:{targetType,targetId,id:{startsWith:'read2-'}}})
 ]);
 return Response.json({sources,latest,count},{headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
}
