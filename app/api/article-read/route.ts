import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { articleRead } from '@/lib/trackView';

const headers={'Cache-Control':'private, no-store',Vary:'Cookie'};
export async function POST(req: Request) {
  if(req.headers.get('sec-fetch-site')!=='same-origin' || req.headers.get('content-type')!=='application/json')
    return new Response(null,{status:403,headers});
  try {
    const raw=await req.text();
    if(raw.length>4096)return new Response(null,{status:413,headers});
    const {type,id,data}=JSON.parse(raw);
    if(!['blog','news'].includes(type) || typeof id!=='string' || !/^[\w-]{1,90}$/.test(id))
      return new Response(null,{status:400,headers});
    const session=await getServerSession(authOptions);
    const count=await articleRead(type,id,(session?.user as any)?.id,data);
    return count===undefined ? new Response(null,{status:204,headers}) : Response.json({count},{headers});
  } catch {
    return new Response(null,{status:503,headers});
  }
}
