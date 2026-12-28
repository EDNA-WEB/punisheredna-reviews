import {createHmac} from 'node:crypto';
import {prisma} from './prisma';
const key=process.env.NEXTAUTH_SECRET||process.env.AUTH_SECRET;
export const networkKey=(ip:string)=>'article-exclude:'+createHmac('sha256',key!).update('owner-ip:'+ip).digest('hex');
export async function ownerNetwork(ip:string){
 if(!key||!ip)return false;
 const row=await prisma.rateLimitBucket.findUnique({where:{key:networkKey(ip)},select:{resetAt:true}});
 return !!row&&row.resetAt>new Date();
}
