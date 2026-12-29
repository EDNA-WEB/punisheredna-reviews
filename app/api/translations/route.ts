import { NextResponse } from 'next/server';
import { REGISTRY_CS } from '@/lib/translationRegistryCs';
import { revalidateTag } from 'next/cache';
import { memoForget } from '@/lib/memoCache';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { TRANSLATION_REGISTRY, activeTranslations } from '@/lib/translationRegistry';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== 'ADMIN') return null;
  return session;
}

// Zosynchronizuje zoznam kľúčov z registra do databázy (nové pridá, existujúce
// nechá tak — anglický a český preklad, čo tam admin doplnil, sa nikdy neprepíše).
export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Nemáš oprávnění k této akci.' }, { status: 403 });

  await Promise.all(
    TRANSLATION_REGISTRY.map((entry) =>
      prisma.translationString.upsert({
        where: { key: entry.key },
        update: { sk: entry.sk, group: entry.group },
        create: { key: entry.key, group: entry.group, sk: entry.sk, cs: REGISTRY_CS[entry.key] ?? null }
      })
    )
  );

  const all = await prisma.translationString.findMany({ where:activeTranslations, orderBy: [{ group: 'asc' }, { key: 'asc' }] });
  revalidateTag('translations', 'max');
  memoForget('dict:');
  return NextResponse.json(all);
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Nemáš oprávnění k této akci.' }, { status: 403 });

  const { items } = await req.json();
  if (!Array.isArray(items)) return NextResponse.json({ error: 'Neplatná data.' }, { status: 400 });

  await Promise.all(
    items.map((item: { key: string; en?: string; cs?: string }) =>
      prisma.translationString.update({
        where: { key: item.key },
        data: { en: item.en || null, cs: item.cs || null }
      }).catch(() => null)
    )
  );

  revalidateTag('translations', 'max');

  memoForget('dict:');

  return NextResponse.json({ ok: true });
}
