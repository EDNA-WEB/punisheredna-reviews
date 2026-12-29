import {growSeries} from '@/lib/seriesImport';
import {maintainCatalog} from '@/lib/catalogCare';
import {refreshWeekend} from '@/lib/boxHistory';
import {checkStreams} from '@/lib/streams';
import { syncTrailers } from '@/lib/trailerSync';

export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    return Response.json({ ok: true, ...(await Promise.all([syncTrailers(),growSeries(),maintainCatalog().catch(console.error),checkStreams().catch(console.error),refreshWeekend().catch(console.error)]))[0] });
  } catch (error) {
    console.error('[trailer cron]', error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
