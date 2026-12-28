import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {storeChart,importStep,pendingCount} from '@/lib/chartSync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Príjem rebríčka „Top 10 tento týden“ od bota (GitHub Actions, raz za 6 h).
// GET               → stav (posledná aktualizácia, či je čas na novú)
// POST              → { items: [{ sourceId, title, year }] } od 1. miesta
// POST ?krok=import → doplní chýbajúce tituly z TMDb (po 3)
// Chránené hlavičkou Authorization: Bearer <CRON_SECRET>.

const REFRESH_HOURS = 6;


function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  return !!secret && req.headers.get('authorization') === `Bearer ${secret}`;
}


export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const last = await prisma.top10Entry.findFirst({ orderBy: { updatedAt: 'desc' }, select: { updatedAt: true } });
  const ageHours = last ? (Date.now() - last.updatedAt.getTime()) / 3_600_000 : null;
  return NextResponse.json({ updatedAt: last?.updatedAt ?? null, ageHours, due: ageHours === null || ageHours >= REFRESH_HOURS - 0.25, pending: await pendingCount() });
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (new URL(req.url).searchParams.get('krok') === 'import') {
    try {
      return NextResponse.json({ ok: true, ...(await importStep()) });
    } catch (error) {
      console.error('[api/cron/top10 import]', error);
      return NextResponse.json({ error: 'Import zlyhal.' }, { status: 500 });
    }
  }

  const body=await req.json().catch(()=>null);
  return storeChart(Array.isArray(body?.items)?body.items:[]);
}
