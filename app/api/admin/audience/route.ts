import {audienceOwner,audienceReport} from '@/lib/audienceReport';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(!await audienceOwner())return new Response(null,{status:403});
 const q=new URL(req.url).searchParams;
 const days=Number(q.get('days')),article=q.get('article')||'',channel=q.get('channel')||'';
 if(![1,7,30,90].includes(days)||article&&!/^(news|blog):[\w-]{1,90}$/.test(article)||channel.length>90)return new Response(null,{status:400});
 return Response.json(await audienceReport(days,article,channel),{headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
}
