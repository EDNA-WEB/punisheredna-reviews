import Link from 'next/link';
import type React from 'react';
import { prisma } from '@/lib/prisma';
import { getCachedSiteStats } from '@/lib/cachedMovieData';
import { sharpImage } from '@/lib/imageQuality';

// Prihlásenie a registrácia — schválený návrh č. 5: záložky Přihlášení / Registrace v jednom okne,
// vpravo fialový panel s výhodami účtu, plagátmi a počtom titulov.
export default async function AuthLayout({ tab, children,en=false }: { en?:boolean;tab: 'login' | 'register'; children: React.ReactNode }) {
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
          <nav className="kf-auth-tabs" aria-label={en?"Account":"Účet"}>
            <Link href={en?'/en/login':'/login'} aria-current={tab === 'login' ? 'page' : undefined}>{en?"Sign in":"Přihlášení"}</Link>
            <Link href={en?'/en/register':'/register'} aria-current={tab === 'register' ? 'page' : undefined}>{en?"Register":"Registrace"}</Link>
          </nav>
          {children}
          <p className="kf-auth-alt">
            {tab === 'login' ? <>{en?'New here? ':'Nemáte účet? '}<Link href={en?'/en/register':'/register'}>{en?"Create an account ›":"Zaregistrovat se ›"}</Link></> : <>{en?'Already registered? ':'Už máte účet? '}<Link href={en?'/en/login':'/login'}>{en?"Sign in ›":"Přihlaste se ›"}</Link></>}
          </p>
        </div>
      </div>
      <aside className="kf-auth-r">
        <div>
          <h2>{en?"Your KrálFilmu account":"Váš filmový účet na KrálFilmu"}</h2>
          <ul>
            <li>{en?"Rate movies and shows":"Hodnoťte filmy a seriály"}</li>
            <li>{en?"Join the discussion":"Diskutujte pod novinkami"}</li>
            <li>{en?"Help shape reader rankings":"Ovlivněte Žebříčky čtenářů"}</li>
          </ul>
        </div>
        {posters.length > 0 && (
          <div className="kf-auth-ps">
            {posters.map((p) => <img key={p.id} src={sharpImage(p.poster!, 342) || p.poster!} alt="" />)}
          </div>
        )}
        {!!stats?.totalMovies && (
          <span className="kf-auth-ct"><b>{new Intl.NumberFormat(en?'en-GB':'cs-CZ').format(stats.totalMovies)}</b> {en?'movies and TV shows in the database':'filmů a seriálů v databázi'}</span>
        )}
      </aside>
    </div>
  );
}
