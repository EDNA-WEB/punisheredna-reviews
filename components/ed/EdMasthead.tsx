'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ED_NAV } from './nav';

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
  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    {d}
  </svg>
);

// Schválená hlavička č. 3: biely pás (dátum, logo v strede, hľadanie a účet), pod ním tmavý pás s rubrikami.
export default function EdMasthead({ date, account, search, adminHref }: { logo?: ReactNode; date: string; account: ReactNode; search?: ReactNode; adminHref?: string | null }) {
  const pathname = usePathname() || '/';
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const active = (href: string) => !href.includes('?') && pathname.startsWith(href);
  const close = () => { setMenu(false); setSearchOpen(false); };

  return (
    <header className="ed mh" onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <div className="mh-top">
        <div className="mh-date">
          <b>{date}</b>
          <Link href="/napis-nam">Napište nám</Link>
        </div>
        <button type="button" className="mh-btn mh-menu" aria-label="Menu" aria-expanded={menu}
          onClick={() => { setMenu(!menu); setSearchOpen(false); }}><Svg d={menu ? Icon.close : Icon.menu} /></button>
        <Link href="/" className="mh-logo" aria-label="KrálFilmu.cz" onClick={close}><Brand /></Link>
        <div className="mh-right">
          <button type="button" className="mh-btn" aria-label="Vyhledávání" aria-expanded={searchOpen}
            onClick={() => { setMenu(false); setSearchOpen(!searchOpen); }}><Svg d={searchOpen ? Icon.close : Icon.search} /></button>
          <div className="mh-account">{account}</div>
        </div>
      </div>
      <nav className="mh-nav" aria-label="Rubriky">
        <div className="mh-nav-in">
          {ED_NAV.map(l => <Link key={l.href} href={l.href} aria-current={active(l.href) ? 'page' : undefined} onClick={close}>{l.label}</Link>)}
        </div>
      </nav>
      {searchOpen && <div className="mh-search"><div>{search}</div></div>}
      {menu && <nav className="mh-dir" aria-label="Všechny rubriky">
        {ED_NAV.map(l => <Link key={l.href} href={l.href} onClick={close}>{l.label}</Link>)}
        <Link href="/napis-nam" onClick={close}>Napište nám</Link>
        {adminHref && <Link href={adminHref} onClick={close}>Administrace</Link>}
        <small>{date}</small>
      </nav>}
    </header>
  );
}
