'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { signOut } from 'next-auth/react';

// Menu účtu v hlavičke (klik na avatar): tmavý panel v štýle hlavičky č. 4.
// Na mobile sa otvorí ako panel cez celú šírku pod hlavičkou.
const P: Record<string, ReactNode> = {
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  note: <><path d="M5 3h10l4 4v14H5z" /><path d="M15 3v4h4M8 12h8M8 16h6" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  cog: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  shield: <path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z" />,
  out: <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>
};
const I = ({ n }: { n: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>
);

export default function AccountMenu({ alerts=0,userId, userName, userAvatar, unread, adminHref, isAdmin }: {
  userId: string; userName: string | null; userAvatar: string | null; alerts?:number; unread: number; adminHref: string | null; isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const en=pathname==='/en'||pathname.startsWith('/en/');

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);

  const name = userName || (en?"My account":"Můj účet");
  const av = (size: string) => userAvatar
    ? <img src={userAvatar} alt="" className={`kf-acc-av ${size}`} />
    : <span className={`kf-acc-av ${size} ph`}>{name.slice(0, 1).toUpperCase()}</span>;
  const item = (href: string, icon: string, label: string, extra?: ReactNode) => (
    <Link href={href} onClick={() => { if (href === pathname) setOpen(false); }} className="kf-acc-it" aria-current={pathname === href ? 'page' : undefined}>
      <I n={icon} /><span>{label}</span>{extra}
    </Link>
  );

  return (
    <div className="kf-acc" ref={box}>
      <button type="button" className="kf-acc-btn" aria-label={en?"My account":"Můj účet"} aria-expanded={open} onClick={() => setOpen(!open)}>
        {av('s')}
        {unread+alerts > 0 && <i className="kf-acc-dot">{unread+alerts > 9 ? '9+' : unread+alerts}</i>}
      </button>
      {open && (
        <div className="kf-acc-panel" role="menu">
          <Link href={`/profile/${userId}`} className="kf-acc-head">
            {av('l')}
            <span><b>{name}</b><small>{en?"View profile":"Zobrazit profil"}</small></span>
          </Link>
          <div className="kf-acc-sec">
            {item('/messages', 'mail', (en?"Messages":"Pošta"), unread > 0 ? <em>{unread}</em> : null)}
            {item(en?'/en/watchlist':'/watchlist', 'list', (en?"Watchlist":"Chci vidět"),alerts?<em>{alerts}</em>:null)}
            {item('/oblubeni', 'heart', (en?"Favourites":"Oblíbení uživatelé"))}
            {item('/navstevnici', 'eye', (en?"Visitors":"Návštěvníci"))}
            {item('/aktivita', 'pulse', (en?"Activity":"Aktivita"))}
            {item(en?'/en/notes':'/poznamky', 'note', (en?"Notes":"Poznámky"))}
            {item('/nastavenia', 'cog', (en?"Settings":"Nastavení"))}
          </div>
          <div className="kf-acc-sec">
            {item('/movie/pridat', 'plus', (en?"Add a movie":"Přidat film"))}
            {item('/osobnost/pridat', 'plus', (en?"Add a person":"Přidat osobnost"))}
            {adminHref && item(adminHref, 'shield', isAdmin ? (en?"Admin":"Administrace") : (en?"Write a story":"Napsat novinku"))}
          </div>
          <button type="button" className="kf-acc-out" onClick={() => signOut({ callbackUrl: en?'/en':'/' })}>
            <I n="out" /><span>{en?"Sign out":"Odhlásit se"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
