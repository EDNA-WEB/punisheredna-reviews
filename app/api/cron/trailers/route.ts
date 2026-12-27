import { syncTrailers } from '@/lib/trailerSync';

export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    return Response.json({ ok: true, ...await syncTrailers() });
  } catch (error) {
    console.error('[trailer cron]', error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
