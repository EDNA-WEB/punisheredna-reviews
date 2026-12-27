import { after } from 'next/server';
import { syncTrailers } from '@/lib/trailerSync';
import EdHome from '@/components/ed/EdHome';
import { loadEdHome } from '@/lib/edHome';

// Titulná strana redakčného webu KrálFilmu.cz (dizajn: components/ed).
export const dynamic = 'force-dynamic';

export const maxDuration = 60;
let nextCheck = 0;

export default async function HomePage() {
  if (process.env.VERCEL_ENV === 'production' && Date.now() >= nextCheck) {
    nextCheck = Date.now() + 120000;
    after(async () => {
      try { await syncTrailers(); }
      catch (error) { console.error('[trailer fallback]', error); }
    });
  }
  const data = await loadEdHome();
  return <EdHome d={data} />;
}
