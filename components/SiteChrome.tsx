'use client';

import { usePathname } from 'next/navigation';

// Verejná "obálka" webu (tapeta, horná lišta, menu, štatistiky, pätička).
// V administrácii sa NEzobrazuje — tá má vlastné rozhranie (app/admin/layout.tsx).
// Rozhoduje sa v prehliadači podľa aktuálnej adresy, pretože hlavný layout sa
// pri prechode medzi stránkami znova nevykresľuje (pri príchode z hlavnej
// stránky do administrácie by inak obálka ostala).
export default function SiteChrome({ top, footer, children }: { top: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname() || '';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return <>{children}</>;
  // Zdieľaný článok — bez akýchkoľvek prvkov webu
  if (pathname.startsWith('/sdilet/')) return <>{children}</>;
  // Nový dizajn: úvodná stránka a profil filmu idú cez celú šírku (vlastné
  // rozloženie), ostatné stránky zatiaľ v pôvodnom obsahovom stĺpci.
  const fullWidth = pathname === '/' || /^\/movie\/[^/]+\/?$/.test(pathname);
  return (
    <>
      {top}
      {fullWidth ? (
        <main className="bg-white min-h-screen">{children}</main>
      ) : (
        <div className="main-content-shell max-w-6xl mx-auto px-5 sm:px-6 pt-6 pb-20 bg-bg min-h-screen">{children}</div>
      )}
      {footer}
    </>
  );
}
