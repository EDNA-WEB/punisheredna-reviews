import Link from 'next/link';
import type React from 'react';
import { sharpImage } from '@/lib/imageQuality';
import type { MailConv } from '@/lib/kfMessages';
import NewMessageSearch from '@/components/NewMessageSearch';

// Pošta — schválený návrh č. 4: vľavo konverzácie, v strede rozhovor, vpravo karta druhého používateľa.
const when = (d: Date) => {
  const x = new Date(d);
  const today = new Date();
  if (x.toDateString() === today.toDateString()) return x.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague' });
  const y = new Date(today.getTime() - 86400000);
  if (x.toDateString() === y.toDateString()) return 'včera';
  return x.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Prague' });
};
const av = (u: { name: string; avatar: string | null }, size: number) =>
  u.avatar ? <img src={sharpImage(u.avatar, size * 2) || u.avatar} alt="" className="kf-mail-av" style={{ width: size, height: size }} /> : <span className="kf-mail-av ph" style={{ width: size, height: size }}>{u.name.slice(0, 1).toUpperCase()}</span>;

export default function MailShell({ list, activeId, center, card }: { list: MailConv[]; activeId?: string; center: React.ReactNode; card?: React.ReactNode }) {
  const requests = list.filter((c) => c.state === 'request');
  const convs = list.filter((c) => c.state !== 'request');
  const row = (c: MailConv) => (
    <Link key={c.user.id} href={`/messages/${c.user.id}`} className={`kf-mail-cv ${c.unread ? 'un' : ''} ${c.user.id === activeId ? 'act' : ''}`}>
      {av(c.user, 48)}
      <span className="t">
        <b>{c.user.name}</b>
        <small>
          {c.state === 'declined' ? 'Zamítnuto' : c.state === 'waiting' ? 'Čeká na potvrzení' : c.state === 'request' ? 'Chce s tebou komunikovat' : `${c.lastMine ? 'Vy: ' : ''}${c.lastText}`}
        </small>
      </span>
      <span className="tm">
        {when(c.lastAt)}
        {c.unread > 0 && <i>{c.unread > 99 ? '99+' : c.unread}</i>}
      </span>
    </Link>
  );
  return (
    <div className="kf kf-mail">
      <div className="kf-w">
        <div className="kf-ph kf-mail-ph"><h1>Pošta</h1></div>
        <div className={`kf-mail-app ${activeId ? 'open' : ''} ${card ? 'with-card' : ''}`}>
          <aside className="kf-mail-side">
            <div className="kf-mail-search"><NewMessageSearch /></div>
            {requests.length > 0 && (
              <>
                <h5>Žádosti</h5>
                {requests.map(row)}
              </>
            )}
            <h5>Konverzace</h5>
            {convs.length === 0 ? <p className="kf-mail-empty">Zatím nemáte žádné konverzace. Najděte si někoho výše a napište mu.</p> : convs.map(row)}
          </aside>
          <section className="kf-mail-chat">{center}</section>
          {card && <aside className="kf-mail-card">{card}</aside>}
        </div>
      </div>
    </div>
  );
}

export function MailCard({ user, stats }: { user: { id: string; name: string; avatar: string | null; createdAt: Date }; stats: { ratings: number; fans: number } }) {
  return (
    <>
      {av(user, 96)}
      <b className="nm">{user.name}</b>
      <span className="sk">Členem od {new Date(user.createdAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' })}</span>
      <div className="st">
        <div><b>{stats.ratings}</b><span>hodnocení</span></div>
        <div><b>{stats.fans}</b><span>{stats.fans === 1 ? 'fanoušek' : 'fanoušků'}</span></div>
      </div>
      <Link href={`/profile/${user.id}`} className="kf-btn d" style={{ width: '100%' }}>Zobrazit profil</Link>
      <p className="hint">Nahlásit nebo zablokovat můžete přes nabídku „⋮“ v hlavičce rozhovoru.</p>
    </>
  );
}
