import {growSeries} from '@/lib/seriesImport';
import {checkStreams} from '@/lib/streams';
import { daily } from '@/lib/dailyCatalog';
import { after } from 'next/server';
import { syncTrailers } from '@/lib/trailerSync';
import EdHome from '@/components/ed/EdHome';
import { loadEdHome } from '@/lib/edHome';

// Titulná strana redakčného webu KrálFilmu.cz (dizajn: components/ed).
export const metadata={alternates:{canonical:'/',types:{'application/rss+xml':'/feed.xml'}}};
export const dynamic = 'force-dynamic';

export const maxDuration = 60;
let nextCheck = 0;

export default async function HomePage() {
  if (process.env.VERCEL_ENV === 'production' && Date.now() >= nextCheck) {
    nextCheck = Date.now() + 120000;
    after(async () => {
      const tasks:Promise<unknown>[]=[syncTrailers(),checkStreams(),growSeries()];
      const hour=new Date().getUTCHours();
      if(hour>=6) tasks.push(daily('catalog','fallback'));
      if(hour>=7) tasks.push(daily('cinema','fallback'));
      const results=await Promise.allSettled(tasks);
      for(const row of results) if(row.status==='rejected') console.error('[fallback]',row.reason);
    });
  }
  const data = await loadEdHome();
  return <EdHome d={data} />;
}
