'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';

// Hlavička magazínu: horná lišta (dátum, účet), logo v strede,
// pod ním rubriky v kapitálkach medzi tenkými linkami.
export const ED_NAV = [
  { href: '/novinky', label: 'Zprávy' },
  { href: '/recenzie', label: 'Recenze' },
  { href: '/recenzie?types=Film', label: 'Filmy' },
  { href: '/recenzie?types=Seri%C3%A1l', label: 'Seriály' },
  { href: '/kino', label: 'V kinech' },
  { href: '/vod', label: 'Streaming' },
  { href: '/box-office', label: 'Box Office' },
  { href: '/rebricky', label: 'Žebříčky' }
];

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

export default function EdMasthead({ logo, date, account, search }: { logo: ReactNode; date: string; account: ReactNode; search?: ReactNode }) {
  const pathname = usePathname() || '/';
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const active = (href: string) => !href.includes('?') && pathname.startsWith(href);

  return (
    <header className="ed bg-white">
      <div className="border-b border-[color:var(--ed-rule)]">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-10 flex items-center justify-between ed-sans text-[12px] font-semibold uppercase tracking-[.08em] text-[color:var(--ed-muted)]">
          <span className="hidden sm:inline">{date}</span>
          <span className="sm:hidden">KrálFilmu.cz</span>
          <div className="flex items-center gap-5">
            <Link href="/napis-nam" className="hidden sm:inline hover:text-[color:var(--ed-ink)]">
              Napište nám
            </Link>
            {account}
          </div>
        </div>
      </div>

      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-[88px] sm:h-[112px] grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setMenu((v) => !v)} className="w-10 h-10 -ml-2 inline-flex items-center justify-center hover:text-[color:var(--ed-red)]" aria-label="Menu" aria-expanded={menu}>
            <Svg d={menu ? Icon.close : Icon.menu} />
          </button>
          <button type="button" onClick={() => setSearchOpen((v) => !v)} className="w-10 h-10 inline-flex items-center justify-center hover:text-[color:var(--ed-red)]" aria-label="Hledat" aria-expanded={searchOpen}>
            <Svg d={Icon.search} />
          </button>
        </div>
        <Link href="/" aria-label="KrálFilmu.cz" className="justify-self-center">
          {logo}
        </Link>
        <div className="justify-self-end">
          <Link href="/recenzie" className="hidden md:inline-flex h-9 px-4 items-center border border-[color:var(--ed-ink)] ed-sans text-[12px] font-bold uppercase tracking-[.1em] hover:bg-[color:var(--ed-ink)] hover:text-white transition-colors">
            Recenze kritika
          </Link>
        </div>
      </div>

      <nav className="hidden md:block border-y border-[color:var(--ed-rule)]" aria-label="Rubriky">
        <ul className="max-w-[1240px] mx-auto px-5 sm:px-8 h-12 flex items-center justify-center gap-8 ed-sans text-[13px] font-bold uppercase tracking-[.1em]">
          {ED_NAV.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={`relative py-3.5 transition-colors ${active(l.href) ? 'text-[color:var(--ed-red)]' : 'hover:text-[color:var(--ed-red)]'}`}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav className="md:hidden border-y border-[color:var(--ed-rule)] overflow-x-auto ed-noscroll" aria-label="Rubriky">
        <ul className="px-5 h-11 flex items-center gap-6 whitespace-nowrap ed-sans text-[12.5px] font-bold uppercase tracking-[.1em]">
          {ED_NAV.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      {searchOpen && search && (
        <div className="border-b border-[color:var(--ed-rule)] bg-[color:var(--ed-tint)]">
          <div className="max-w-[760px] mx-auto px-5 py-5">{search}</div>
        </div>
      )}
      {menu && (
        <div className="border-b border-[color:var(--ed-rule)]">
          <ul className="max-w-[1240px] mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-3 ed-display text-[22px]">
            {ED_NAV.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setMenu(false)} className="hover:text-[color:var(--ed-red)]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
