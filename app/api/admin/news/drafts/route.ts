import {getSessionOrMobile} from '@/lib/adminAuth';
import {prisma} from '@/lib/prisma';
import {slugify} from '@/lib/slugify';
import {parseStory} from '@/lib/storyImport';

async function save(req:Request){
 const session=await getSessionOrMobile();
 const user=session?.user as any;
 if(!user?.id||(user.role!=='ADMIN'&&!user.isEditor))return Response.json({error:'Bez oprávnění.'},{status:403});
 const id=new URL(req.url).searchParams.get('id');
 if(req.method==='PUT'&&!id)return Response.json({error:'Chybí id.'},{status:400});
 let story;
 try{story=parseStory(await req.text())}
 catch(e){return Response.json({error:e instanceof Error?e.message:'Chybná data.'},{status:400})}
 const data={...story,movieId:story.movieId||null,coverImage:story.coverImage||null,isDraft:true,publishAt:null};
 const select={id:true,slug:true,isDraft:true};
 if(req.method==='POST'){
   const slug=(slugify(data.title).slice(0,100)||'koncept')+'-'+crypto.randomUUID().slice(0,8);
   return Response.json(await prisma.newsPost.create({data:{...data,slug,authorId:user.id},select}),{status:201});
 }
 const result=await prisma.$transaction(async tx=>{
   const where={id:id!,isDraft:true,...(user.role==='ADMIN'?{}:{authorId:user.id})};
   const before=await tx.newsPost.findFirst({where});
   if(!before)return null;
   const updated=await tx.newsPost.updateMany({where:{...where,body:before.body,title:before.title},data});
   if(!updated.count)return null;
   const {title,body,summary,coverImage}=before;
   await tx.articleRevision.create({data:{title,body,summary,coverImage,newsPostId:before.id,editedById:user.id}});
   return {id:before.id,slug:before.slug,isDraft:true};
 });
 return result?Response.json(result):Response.json({error:'Koncept není dostupný nebo se změnil.'},{status:409});
}
export const POST=save;
export const PUT=save;
