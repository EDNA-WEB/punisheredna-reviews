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
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    {d}
  </svg>
);

export default function EdMasthead({ date, account, search }: { logo: ReactNode; date: string; account: ReactNode; search?: ReactNode }) {
  const pathname = usePathname() || '/';
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const active = (href: string) => !href.includes('?') && pathname.startsWith(href);

  return (
    <header className="ed cinema" onKeyDown={e => {
      if (e.key === 'Escape') { setMenu(false); setSearchOpen(false); }
    }}>
      <div className="bar">
        <Link href="/" aria-label="KrálFilmu.cz" onClick={() => {setMenu(false);setSearchOpen(false)}}><Brand /></Link>
        <nav aria-label="Rubriky">
          {ED_NAV.map(l => <Link key={l.href} href={l.href} aria-current={active(l.href) ? 'page' : undefined}
            onClick={() => setSearchOpen(false)}>{l.label}</Link>)}
        </nav>
        <button type="button" aria-label="Vyhledávání" aria-expanded={searchOpen}
          onClick={() => {setMenu(false);setSearchOpen(!searchOpen)}}><Svg d={searchOpen ? Icon.close : Icon.search} /></button>
        <div className="account">{account}</div>
        <button type="button" aria-label="Menu" aria-expanded={menu}
          onClick={() => {setMenu(!menu);setSearchOpen(false)}}><Svg d={menu ? Icon.close : Icon.menu} /></button>
      </div>
      {searchOpen && <div className="bg-card text-ink"><div className="max-w-[760px] mx-auto p-5">{search}</div></div>}
      {menu && <nav className="directory" aria-label="Všechny rubriky">
        {ED_NAV.map(l => <Link key={l.href} href={l.href} onClick={() => setMenu(false)}>{l.label}</Link>)}
        <Link href="/napis-nam" onClick={() => setMenu(false)}>Napište nám</Link>
        <small>{date}</small>
      </nav>}
    </header>
  );
}
