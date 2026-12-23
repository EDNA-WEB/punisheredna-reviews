import Link from 'next/link';
import type React from 'react';
import { prisma } from '@/lib/prisma';
import { getCachedSiteStats } from '@/lib/cachedMovieData';
import { sharpImage } from '@/lib/imageQuality';

// Prihlásenie a registrácia — schválený návrh č. 5: záložky Přihlášení / Registrace v jednom okne,
// vpravo fialový panel s výhodami účtu, plagátmi a počtom titulov.
export default async function AuthLayout({ tab, children }: { tab: 'login' | 'register'; children: React.ReactNode }) {
  const [stats, posters] = await Promise.all([
    getCachedSiteStats().catch(() => ({ totalMovies: 0 } as any)),
    prisma.movie
      .findMany({ where: { approved: true, poster: { not: null }, ratings: { some: {} } }, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, poster: true } })
      .catch(() => [])
  ]);
  return (
    <div className="kf kf-auth">
      <div className="kf-auth-l">
        <div className="kf-auth-box">
          <nav className="kf-auth-tabs" aria-label="Účet">
            <Link href="/login" aria-current={tab === 'login' ? 'page' : undefined}>Přihlášení</Link>
            <Link href="/register" aria-current={tab === 'register' ? 'page' : undefined}>Registrace</Link>
          </nav>
          {children}
          <p className="kf-auth-alt">
            {tab === 'login' ? <>Nemáte účet? <Link href="/register">Zaregistrovat se ›</Link></> : <>Už máte účet? <Link href="/login">Přihlaste se ›</Link></>}
          </p>
        </div>
      </div>
      <aside className="kf-auth-r">
        <div>
          <h2>Váš filmový účet na KrálFilmu</h2>
          <ul>
            <li>Hodnoťte filmy a seriály</li>
            <li>Diskutujte pod novinkami</li>
            <li>Ovlivněte Žebříčky čtenářů</li>
          </ul>
        </div>
        {posters.length > 0 && (
          <div className="kf-auth-ps">
            {posters.map((p) => <img key={p.id} src={sharpImage(p.poster!, 342) || p.poster!} alt="" />)}
          </div>
        )}
        {!!stats?.totalMovies && (
          <span className="kf-auth-ct"><b>{new Intl.NumberFormat('cs-CZ').format(stats.totalMovies)}</b> filmů a seriálů v databázi</span>
        )}
      </aside>
    </div>
  );
}
