import Link from 'next/link';
import Logo from '../Logo';

const YEAR = new Date().getFullYear();

const COLS: { title: string; links: [string, string][] }[] = [
  { title: 'Rubriky', links: [['/', 'Zprávy'], ['/recenzie', 'Recenze'], ['/kino', 'V kinech'], ['/vod', 'Streaming'], ['/box-office', 'Box Office']] },
  { title: 'O webu', links: [['/provozovatel', 'Provozovatel'], ['/napis-nam', 'Kontakt'], ['/novinky', 'Archiv zpráv']] },
  { title: 'Právní', links: [['/pravidla', 'Pravidla'], ['/zasady-ochrany-udajov', 'Ochrana údajů'], ['/cookies', 'Cookies']] }
];

// Pätička: čierna, logo + stĺpce odkazov, copyright.
export default function NewsFooter() {
  return (
    <footer className="kr kr-black mt-16">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-5 py-10 grid gap-8 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="KrálFilmu.cz">
            <Logo className="h-[30px] w-auto !text-white" />
          </Link>
          <p className="mt-4 text-[14px] leading-[1.6] text-[#aaa] max-w-[300px]">Zprávy ze světa filmu a seriálů a recenze, kterým můžete věřit.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2 className="text-[14px] font-bold uppercase tracking-[.04em] text-[#f2f2f2]">{c.title}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-[14px] text-[#aaa] hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#2a2a2a]">
        <p className="max-w-[1080px] mx-auto px-4 sm:px-5 py-4 text-[12.5px] text-[#777]">Copyright © {YEAR} KrálFilmu.cz</p>
      </div>
    </footer>
  );
}
