import {getSessionOrMobile} from '@/lib/adminAuth';
import {tmdbSearchMovie,tmdbGetDetails} from '@/lib/tmdb';

export async function GET(req:Request){
 const user=(await getSessionOrMobile())?.user as any;
 if(!user?.id||(!user.isEditor&&user.role!=='ADMIN'))return Response.json({error:'Přihlaste se jako redaktor.'},{status:403});
 const params=new URL(req.url).searchParams;
 const id=Number(params.get('id')),type=params.get('type'),query=params.get('q')?.trim()||'';
 try{
   if(Number.isSafeInteger(id)&&id>0&&(type==='movie'||type==='tv')){
     const detail=await tmdbGetDetails(id,type,AbortSignal.timeout(9000));
     const urls=[...detail.photoUrls,detail.poster].filter(Boolean);
     return Response.json({urls,title:detail.title});
   }
   if(query.length>=2&&query.length<=120)return Response.json({results:await tmdbSearchMovie(query)});
   return Response.json({error:'Zadejte název.'},{status:400});
 }catch{return Response.json({error:'TMDB je nedostupné. Zkuste to znovu nebo použijte vlastní soubor.'},{status:502})}
}
