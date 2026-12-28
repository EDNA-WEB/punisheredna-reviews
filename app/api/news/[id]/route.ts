import {english} from '@/lib/edition';
import {ready,saveEN} from '@/lib/englishNews';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit, summarizeArticleChanges } from '@/lib/auditLog';
import { uploadImage } from '@/lib/cloudinary';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== 'ADMIN') return null;
  return session;
}

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { params } = { ...ctx, params: await ctx.params };
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Nemáš oprávnění k této akci.' }, { status: 403 });

  const data = await req.json();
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

  const before = await prisma.newsPost.findUnique({ where: { id: params.id } });
  if (!before) return NextResponse.json({ error: 'Novinka se nenašla.' }, { status: 404 });

  await prisma.articleRevision.create({
    data: {
      newsPostId: before.id,
      title: before.title,
      summary: before.summary,
      body: before.body,
      coverImage: before.coverImage,
      editedById: (session.user as any).id
    }
  });

  let coverUrl = data.coverImage || null;
  if (coverUrl && coverUrl.startsWith('data:image')) {
    coverUrl = await uploadImage(coverUrl, 'articles/news');
  }

  const updated = await prisma.$transaction(async tx=>{
  const saved=await tx.newsPost.update({
    where: { id: params.id },
    data: {
      title: String(data.title).trim(),
      summary: data.summary || '',
      body: data.body || '',
      coverImage: coverUrl,
      movieId: data.movieId || null,
      publishAt: data.publishAt ? new Date(data.publishAt) : null,
      isDraft: !!data.isDraft,
      tags
    }
  });

  await saveEN(tx,saved,en);
  return saved;
  }).catch(e=>{if(e?.meta?.code==='23505')return null;throw e});
  if(!updated)return NextResponse.json({error:'English URL already exists.'},{status:409});
  await logAudit({
    userId: (session.user as any).id,
    userName: (session.user as any).name || 'neznámy',
    action: 'updated',
    targetType: 'news',
    targetId: updated.id,
    targetTitle: updated.title,
    details: summarizeArticleChanges(before, updated)
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { params } = { ...ctx, params: await ctx.params };
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Nemáš oprávnění k této akci.' }, { status: 403 });

  const news = await prisma.newsPost.findUnique({ where: { id: params.id } });
  if (!news) return NextResponse.json({ error: 'Novinka se nenašla.' }, { status: 404 });

  await prisma.newsPost.delete({ where: { id: params.id } });

  await logAudit({
    userId: (session.user as any).id,
    userName: (session.user as any).name || 'neznámy',
    action: 'deleted',
    targetType: 'news',
    targetId: news.id,
    targetTitle: news.title
  });

  return NextResponse.json({ ok: true });
}
