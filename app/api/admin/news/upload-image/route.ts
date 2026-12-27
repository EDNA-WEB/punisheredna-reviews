import { v2 as cloudinary } from 'cloudinary';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { uploadImage } from '@/lib/cloudinary';
import { validateImageDataUrl } from '@/lib/validateUpload';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const isEditor = (session?.user as any)?.isEditor;
  if (!session || (!isAdmin && !isEditor)) {
    return NextResponse.json({ error: 'Nemáš oprávnění k této akci.' }, { status: 403 });
  }

  const { dataUrl } = await req.json().catch(()=>({}));
  const error = validateImageDataUrl(dataUrl);
  if (error) return NextResponse.json({ error }, { status: 400 });
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image')) {
    return NextResponse.json({ error: 'Neplatný obrázek.' }, { status: 400 });
  }

  try {
    // Nahráme obrázok na Cloudinary a vrátime krátku URL — tá sa vloží do
    // textu článku namiesto celej base64 dátovej URL (tá mala tisíce znakov
    // a rýchlo napĺňala limit dĺžky obsahu článku).
    const url = await uploadImage(dataUrl, 'news/content');
    return NextResponse.json({ url });
  } catch (error) {
    const code=(error as {http_code?:number})?.http_code;
    console.error('[editor upload]',code || 'storage unavailable');
    return NextResponse.json({ error: code===401 || code===403 ? 'Úložiště odmítlo přístup. Zkontrolujte konfiguraci Cloudinary.' : code===400 ? 'Úložiště obrázek nepřijalo. Zkontrolujte formát.' : 'Úložiště je nedostupné. Zkuste nahrání znovu.' }, { status: 502 });
  }
}

export async function GET(req:Request){
  const session=await getServerSession(authOptions);
  const user=session?.user as any;
  if(!user || (user.role!=='ADMIN' && !user.isEditor)) return Response.json({error:'Přihlaste se jako redaktor.'},{status:403});
  const q=new URL(req.url).searchParams;
  const title=q.get('title')?.trim();
  if(title){
    const duplicate=await prisma.newsPost.findFirst({where:{title:{equals:title,mode:'insensitive'},id:{not:q.get('id')||''}},select:{id:true}});
    return Response.json({duplicate:!!duplicate},{headers:{'Cache-Control':'private, no-store'}});
  }
  try{
    const page=await cloudinary.api.resources({type:'upload',resource_type:'image',prefix:'punisheredna/news/content/',max_results:36,next_cursor:q.get('cursor')||undefined});
    return Response.json({urls:page.resources.map((r:{secure_url:string})=>r.secure_url),cursor:page.next_cursor||null},{headers:{'Cache-Control':'private, no-store'}});
  }catch{return Response.json({error:'Knihovnu nelze načíst. Nahrání nových obrázků je stále k dispozici.'},{status:502});}
}
