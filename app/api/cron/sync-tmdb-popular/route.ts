import { daily } from '@/lib/dailyCatalog';

export const maxDuration=60;
export async function GET(req:Request){
  const secret=process.env.CRON_SECRET;
  if(!secret || req.headers.get('authorization')!=='Bearer '+secret) return Response.json({ok:false},{status:401});
  try {
    return Response.json({ok:true,...await daily('catalog','cron')});
  }catch(error){
    console.error('[daily cron]',error);
    return Response.json({ok:false},{status:503});
  }
}
