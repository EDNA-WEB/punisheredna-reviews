import Brand from './Brand';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ED_NAV } from './nav';

export default function EdFooter(_props: { logo: ReactNode }) {
  return (
    <footer className="ed bg-[#101018] text-white mt-20">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 pb-10">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="KrálFilmu.cz">
            <Brand tone="night" />
          </Link>
          <p className="ed-serif italic text-[17px] text-white/70 mt-3">Zprávy a recenze ze světa filmu a seriálů</p>
        </div>
        <ul className="mt-9 pt-7 border-t border-white/15 flex flex-wrap justify-center gap-x-8 gap-y-3 ed-sans text-[12.5px] font-bold uppercase tracking-[.1em]">
          {ED_NAV.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-white/85 hover:text-white">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-9 pt-6 border-t border-white/15 flex flex-col sm:flex-row gap-3 items-center justify-between ed-sans text-[12.5px] text-white/50">
          <span>© {new Date().getFullYear()} KrálFilmu.cz · Všechna práva vyhrazena</span>
          <span className="flex flex-wrap justify-center gap-5">
            <Link href="/provozovatel" className="hover:text-white">Provozovatel</Link>
            <Link href="/pravidla" className="hover:text-white">Pravidla</Link>
            <Link href="/zasady-ochrany-udajov" className="hover:text-white">Ochrana údajů</Link>
            <Link href="/cookies" className="hover:text-white">Cookies</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
