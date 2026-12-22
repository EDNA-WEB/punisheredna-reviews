'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import SearchBar from '../SearchBar';
import AvatarMenu from '../AvatarMenu';

const LINKS = [
  { href: '/', label: 'Zprávy' },
  { href: '/recenzie', label: 'Recenze' },
  { href: '/recenzie?types=Film', label: 'Filmy' },
  { href: '/recenzie?types=Seri%C3%A1l', label: 'Seriály' },
  { href: '/kino', label: 'V kinech' },
  { href: '/vod', label: 'Streaming' },
  { href: '/box-office', label: 'Box Office' },
  { href: '/novinky', label: 'Archiv' }
];

const SearchIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </svg>
);

type HeaderUser = { id: string; name: string | null; avatar: string | null } | null;

export default function NewsHeaderNav({ logo, user = null, adminHref = null }: { logo: ReactNode; user?: HeaderUser; adminHref?: string | null }) {
  const pathname = usePathname() || '/';
  const [searchOpen, setSearchOpen] = useState(false);
  const active = (href: string) => (href === '/' ? pathname === '/' : !href.includes('?') && pathname.startsWith(href));

  return (
    <>
      <div className="border-b border-[#2a2a2a]">
        <div className="max-w-[1080px] mx-auto px-4 sm:px-5 h-[50px] flex items-center gap-4">
          <Link href="/" aria-label="KrálFilmu.cz" className="flex-none">
            {logo}
          </Link>
          <button type="button" onClick={() => setSearchOpen((v) => !v)} className="ml-auto w-9 h-9 flex items-center justify-center text-white hover:text-[color:var(--kr-gold)]" aria-label="Hledat" aria-expanded={searchOpen}>
            <SearchIcon />
          </button>
          {adminHref && (
            <Link href={adminHref} className="hidden sm:flex h-8 px-3 rounded-full border border-[#444] text-white text-[13px] font-semibold items-center hover:border-[color:var(--kr-gold)] hover:text-[color:var(--kr-gold)] transition-colors">
              Administrace
            </Link>
          )}
          {user ? (
            <AvatarMenu userId={user.id} userName={user.name} userAvatar={user.avatar} />
          ) : (
            <Link href="/login" className="h-8 px-3.5 rounded-full bg-white text-black text-[13px] font-bold flex items-center hover:bg-[color:var(--kr-gold)] transition-colors">
              Přihlásit
            </Link>
          )}
        </div>
      </div>
      {searchOpen && (
        <div className="bg-white border-b border-[#ddd]">
          <div className="max-w-[1080px] mx-auto px-4 sm:px-5 py-3 text-black">
            <SearchBar />
          </div>
        </div>
      )}
      <nav className="kr-dotnav max-w-[1080px] mx-auto px-4 sm:px-5 h-[40px] flex items-center sm:justify-center overflow-x-auto whitespace-nowrap text-[13.5px]" aria-label="Rubriky">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={`flex-none transition-colors ${active(l.href) ? 'text-[color:var(--kr-gold)] font-semibold' : 'text-white hover:text-[color:var(--kr-gold)]'}`}>
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
