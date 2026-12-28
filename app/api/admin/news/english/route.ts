import {getSessionOrMobile} from '@/lib/adminAuth';
import {prisma} from '@/lib/prisma';
import {ready,saveEN} from '@/lib/englishNews';
import {english} from '@/lib/edition';
export async function PUT(req:Request){return write(req,false)}
export async function POST(req:Request){return write(req,true)}
async function write(req:Request,release:boolean){
 const user=(await getSessionOrMobile())?.user as any;
 if(!user?.id||user.role!=='ADMIN')return Response.json({error:'Forbidden'},{status:403});
 const id=new URL(req.url).searchParams.get('id');
 if(!id)return Response.json({error:'Missing article ID'},{status:400});
 let en;
 try{
 const body=await req.json();
 if(release&&body.live!==true)return Response.json({error:'Confirm publication'},{status:400});
 en=english(body,!release)
 }catch{}
 if(!en)return Response.json({error:'Invalid English draft'},{status:400});
 await ready();
 const saved=await prisma.$transaction(async tx=>{
 const article=await tx.newsPost.findUnique({where:{id}});
 if(!article||release&&(article.isDraft||(article.publishAt&&article.publishAt>new Date())))return false;
 await saveEN(tx,article,en);
 return true;
 });
 return Response.json({saved,slug:saved&&release?en.slug:undefined},{status:saved?200:404});
}
