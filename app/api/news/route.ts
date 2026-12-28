import {english} from '@/lib/edition';
import {ready,saveEN} from '@/lib/englishNews';
import { NextResponse } from 'next/server';
import { clampInt } from '@/lib/queryLimit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slugify';
import { publishedNewsFilterForMember } from '@/lib/publishedFilter';
import { logAudit } from '@/lib/auditLog';
import { uploadImage } from '@/lib/cloudinary';
import { isActiveMember } from '@/lib/membership';

import { getSessionOrMobile } from '@/lib/adminAuth'; // web aj natívna administrácia v appke
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limit = clampInt(searchParams.get('limit'), 20, 1, 50);
  const session = await getSessionOrMobile();
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const isMember = isAdmin || (await isActiveMember((session?.user as any)?.id));
  const news = await prisma.newsPost.findMany({
    where: publishedNewsFilterForMember(isMember),
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { author: { select: { name: true } } }
  });
  return NextResponse.json(news);
}

export async function POST(req: Request) {
  const session = await getSessionOrMobile();
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const isEditor = (session?.user as any)?.isEditor;
  if (!session || (!isAdmin && !isEditor)) {
    return NextResponse.json({ error: 'Nemáš oprávnění k této akci.' }, { status: 403 });
  }

  const data = await req.json();
  if(!isAdmin&&data.en?.live===true)return NextResponse.json({error:'English publishing requires administrator approval.'},{status:403});
  let en;
  try{en=english(data.en,!!data.isDraft)}catch(e){return NextResponse.json({error:(e as Error).message},{status:400})}
  if(en)await ready();
  if (!data.title || !String(data.title).trim()) {
    return NextResponse.json({ error: 'Název je povinný.' }, { status: 400 });
  }
  const tags = Array.isArray(data.tags) ? data.tags.map((t: string) => String(t).trim().toLowerCase()).filter(Boolean) : [];
  if (tags.length < 5) {
    return NextResponse.json({ error: 'Musíš přidat alespoň 5 tagů.' }, { status: 400 });
  }

  let slug = slugify(data.title);
  if (!slug) slug = 'novinka';
  let uniqueSlug = slug;
  let counter = 2;
  while (await prisma.newsPost.findUnique({ where: { slug: uniqueSlug } })) {
    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }

  let coverUrl = data.coverImage || null;
  if (coverUrl && coverUrl.startsWith('data:image')) {
    coverUrl = await uploadImage(coverUrl, 'articles/news');
  }

  const news = await prisma.$transaction(async tx=>{
  const saved=await tx.newsPost.create({
    data: {
      title: String(data.title).trim(),
      slug: uniqueSlug,
      summary: data.summary || '',
      body: data.body || '',
      coverImage: coverUrl,
      movieId: data.movieId || null,
      publishAt: data.publishAt ? new Date(data.publishAt) : null,
      isDraft: !!data.isDraft,
      tags,
      authorId: (session.user as any).id
    }
  });

  await saveEN(tx,saved,en);
  return saved;
  }).catch(e=>{if(e?.meta?.code==='23505')return null;throw e});
  if(!news)return NextResponse.json({error:'English URL already exists.'},{status:409});
  await logAudit({
    userId: (session.user as any).id,
    userName: (session.user as any).name || 'neznámy',
    action: data.isDraft ? 'created' : 'published',
    targetType: 'news',
    targetId: news.id,
    targetTitle: news.title,
    details: data.isDraft ? 'vytvoril ako koncept' : 'vytvoril a rovno zverejnil'
  });

  return NextResponse.json(news, { status: 201 });
}
