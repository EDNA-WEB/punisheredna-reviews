import { prisma } from '@/lib/prisma';
export const dynamic='force-dynamic';
export async function GET(){
  const rows=await prisma.rateLimitBucket.findMany({where:{OR:[
    {key:{startsWith:'last:catalog:'}},{key:{startsWith:'last:cinema:'}}
  ]},orderBy:{resetAt:'desc'},select:{key:true,resetAt:true}});
  const job=(name:string)=>{
    const row=rows.find(r=>r.key.startsWith('last:'+name+':'));
    return row?{lastCompleted:new Date(+row.resetAt-30*86400000).toISOString(),source:row.key.split(':')[2]}:null;
  };
  return Response.json({catalog:job('catalog'),cinema:job('cinema')},{headers:{'Cache-Control':'no-store'}});
}
