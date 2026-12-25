'use client';

import AdRail from './kf/AdRail';

import { usePathname } from 'next/navigation';

// Verejná "obálka" webu (tapeta, horná lišta, menu, štatistiky, pätička).
// V administrácii sa NEzobrazuje — tá má vlastné rozhranie (app/admin/layout.tsx).
// Rozhoduje sa v prehliadači podľa aktuálnej adresy, pretože hlavný layout sa
// pri prechode medzi stránkami znova nevykresľuje (pri príchode z hlavnej
// stránky do administrácie by inak obálka ostala).
// Stránky v novom dizajne (vlastné rozloženie cez celú šírku).
const FULL = [
  /^\/movie\/[^/]+\/?$/, /^\/news\/[^/]+\/?$/, /^\/novinky\/?$/, /^\/filmy\/?$/, /^\/serialy\/?$/, /^\/kino(\/.*)?$/, /^\/vod(\/.*)?$/,
  /^\/box-office\/?$/, /^\/rebricky\/?$/, /^\/login\/?$/, /^\/register\/?$/, /^\/(pravidla|provozovatel|zasady-ochrany-udajov|cookies)\/?$/,
  /^\/profile\/[^/]+\/?$/, /^\/pouzivatelia\/?$/, /^\/diskusie\/?$/, /^\/zoznam\/[^/]+\/?$/, /^\/messages(\/.*)?$/, /^\/osobnost\/[^/]+\/?$/
];

export default function SiteChrome({ top, footer, children }: { top: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname() || '';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return <>{children}</>;
  // Zdieľaný článok — bez akýchkoľvek prvkov webu
  if (pathname.startsWith('/sdilet/')) return <>{children}</>;
  // Nový dizajn: úvodná stránka a profil filmu idú cez celú šírku (vlastné
  // rozloženie), ostatné stránky zatiaľ v pôvodnom obsahovom stĺpci.
  const fullWidth = pathname === '/' || FULL.some((re) => re.test(pathname));
  return (
    <>
      {top}
      <div className="kf-ads">
        <AdRail side="l" />
        <div className="kf-ads-main">
          {fullWidth ? (
            <main className="bg-white min-h-screen">{children}</main>
          ) : (
            <div className="main-content-shell max-w-6xl mx-auto px-5 sm:px-6 pt-6 pb-20 bg-bg min-h-screen">{children}</div>
          )}
        </div>
        <AdRail side="r" />
      </div>
      {footer}
    </>
  );
}
