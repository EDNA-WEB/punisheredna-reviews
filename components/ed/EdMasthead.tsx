'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ED_NAV,EN_NAV } from './nav';
import type { EdTrending } from '@/lib/edTrending';

import Brand from './Brand';

const Icon = {
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  )
};
const Svg = ({ d }: { d: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    {d}
  </svg>
);

// Schválená hlavička č. 4: tmavý pás (fialové logo, rubriky, hľadanie, účet, menu) + zelená lišta „V kurzu“.
export default function EdMasthead({ date, account, search, adminHref, trending }: {
  logo?: ReactNode; date: string; account: ReactNode; search?: ReactNode; adminHref?: string | null; trending?: EdTrending;
}) {
  const pathname = usePathname() || '/';
  const en=pathname==='/en'||pathname.startsWith('/en/');
  const nav=en?EN_NAV:ED_NAV;
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => { setMenu(false); setSearchOpen(false); }, [pathname]);
  const active = (href: string) => !href.includes('?') && pathname.startsWith(href);
  const close = () => { setMenu(false); setSearchOpen(false); };
  const topics = trending?.topics || [];
  const bo = trending?.boxOffice;

  return (
    <header className="ed mh4" onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <div className="mh4-bar">
        <Link href={en?'/en':'/'} className="mh4-logo" aria-label="KrálFilmu.cz" onClick={close}><Brand tone="night" /></Link>
        <nav className="mh4-nav" aria-label={en?'Sections':'Rubriky'}>
          {nav.map(l => <Link key={l.href} href={l.href} aria-current={active(l.href) ? 'page' : undefined} onClick={close}>{l.label}</Link>)}
        </nav>
        <div className="mh4-right">
          <button type="button" className="mh4-btn" aria-label={en?'Search':'Vyhledávání'} aria-expanded={searchOpen}
            onClick={() => { setMenu(false); setSearchOpen(!searchOpen); }}><Svg d={searchOpen ? Icon.close : Icon.search} /></button>
          <div className="mh4-account">{account}</div>
          <button type="button" className="mh4-btn" aria-label="Menu" aria-expanded={menu}
            onClick={() => { setMenu(!menu); setSearchOpen(false); }}><Svg d={menu ? Icon.close : Icon.menu} /></button>
        </div>
      </div>
      {(topics.length > 0 || bo) && (
        <div className="mh4-trend">
          <div className="mh4-trend-in">
            <b>{en?'Trending · USA':'V kurzu · USA'}</b>
            {topics.map(t => <Link key={t.href + t.label} href={t.href} onClick={close}>{t.label}</Link>)}
            {bo && (
              <Link href={bo.href} className="mh4-bo" onClick={close}>
                {en?'Weekend box office':'Víkendové tržby'} {bo.gross && <strong>· #1 {bo.gross}</strong>}
              </Link>
            )}
          </div>
        </div>
      )}
      {searchOpen && <div className="mh4-search"><div>{search}</div></div>}
      {menu && <nav className="mh4-dir" aria-label={en?'All sections':'Všechny rubriky'}>
        {nav.map(l => <Link key={l.href} href={l.href} onClick={close}>{l.label}</Link>)}
        {en&&<><Link href="/en/trailers" onClick={close}>Trailers</Link><Link href="/en/people" onClick={close}>People</Link></>}
        <Link href={en?'/en/contact':'/napis-nam'} onClick={close}>{en?'Contact':'Napište nám'}</Link>
        {adminHref && <Link href={adminHref} onClick={close}>{en?'Admin':'Administrace'}</Link>}
        <small>{date}</small>
      </nav>}
    </header>
  );
}
