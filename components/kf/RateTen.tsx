'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// „Jak se vám líbil?“ — hodnotenie 1–10 (uložené ako 0,5–5 hviezdičiek, rovnaké API ako doteraz).
export default function RateTen({ movieId, initialValue, loggedIn,en=false }: { en?:boolean;movieId: string; initialValue: number; loggedIn: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(Math.round(initialValue * 2));
  const [hover, setHover] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = hover ?? v;

  async function pick(n: number) {
    if (!loggedIn) return router.push(en?'/en/login?callbackUrl='+encodeURIComponent(location.pathname):'/login');
    setBusy(true);
    try {
      const res = n === v
        ? await fetch('/api/ratings', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ movieId }) })
        : await fetch('/api/ratings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ movieId, value: n / 2 }) });
      if (!res.ok) throw new Error();
      setV(n === v ? 0 : n);
      router.refresh();
    } catch {
      alert(en?'Could not save your rating.':'Hodnocení se nepodařilo uložit.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="kf-rate10" onMouseLeave={() => setHover(null)}>
      <div className="kf-rate10-row">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" disabled={busy} className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onClick={() => pick(n)} aria-label={en?n+' out of 10':`${n} z 10`}>
            {n}
          </button>
        ))}
      </div>
      <small>{en?(v?'Your rating '+v+'/10 · Select again to remove':loggedIn?'Choose a rating from 1 to 10':'Sign in to rate'):v ? `Vaše hodnocení: ${v}/10 · klikněte znovu pro smazání` : loggedIn ? 'Klikněte na číslo od 1 do 10' : 'Pro hodnocení se přihlaste'}</small>
    </div>
  );
}
