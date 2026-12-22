import EdHome from '@/components/ed/EdHome';
import { loadEdHome } from '@/lib/edHome';

// Titulná strana redakčného webu KrálFilmu.cz (dizajn: components/ed).
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const data = await loadEdHome();
  return <EdHome d={data} />;
}
