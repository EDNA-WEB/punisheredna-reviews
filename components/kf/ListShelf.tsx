'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import MovieListAddSearch from '@/components/MovieListAddSearch';

type Item = { id: string; movie: { id: string; title: string; slug: string; poster: string | null; year: string | null; contentType?: string | null } };

// Seznam — schválený návrh č. 4: plagáty s číslom a štítkom Film/Seriál, krúžok „Zhlédnuto“
// (rovnaké „Viděl jsem“ ako inde na webe) a ukazovateľ „Zhlédnuto X ze Y“.
export default function ListShelf({ listId, initialItems, isOwn, loggedIn, initialSeen }: { listId: string; initialItems: Item[]; isOwn: boolean; loggedIn: boolean; initialSeen: string[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [seen, setSeen] = useState(new Set(initialSeen));
  const done = items.filter((i) => seen.has(i.movie.id)).length;

  async function toggle(movieId: string) {
    if (!loggedIn) return router.push('/login');
    const on = !seen.has(movieId);
    setSeen((p) => {
      const n = new Set(p);
      if (on) n.add(movieId);
      else n.delete(movieId);
      return n;
    });
    await fetch('/api/seen-movie', { method: on ? 'POST' : 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ movieId }) }).catch(() => {});
  }
  async function remove(itemId: string) {
    setItems((p) => p.filter((i) => i.id !== itemId));
    await fetch(`/api/movie-lists/${listId}/items/${itemId}`, { method: 'DELETE' }).catch(() => {});
  }

  return (
    <div>
      {loggedIn && items.length > 0 && (
        <div className="kf-shelf-prg">
          Zhlédnuto {done} ze {items.length}
          <i><u style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} /></i>
        </div>
      )}
      {isOwn && (
        <div className="kf-shelf-add">
          <MovieListAddSearch listId={listId} onAdded={(movie) => setItems((p) => [...p, { id: `temp-${movie.id}`, movie }])} />
        </div>
      )}
      {items.length === 0 ? (
        <p className="kf-empty" style={{ color: '#9c99b0' }}>Zatím žádné tituly v seznamu.</p>
      ) : (
        <div className="kf-grid kf-shelf">
          {items.map((it, i) => {
            const s = seen.has(it.movie.id);
            const series = it.movie.contentType === 'Seriál';
            return (
              <div key={it.id} className={`kf-pc ${s ? 'dn' : ''}`}>
                <div className="pi">
                  <Link href={`/movie/${it.movie.slug}`} aria-label={it.movie.title}>
                    {it.movie.poster && <img src={it.movie.poster} alt="" loading="lazy" />}
                  </Link>
                  <span className="kf-shelf-n">{i + 1}</span>
                  <button type="button" className="kf-shelf-ck" onClick={() => toggle(it.movie.id)} aria-pressed={s} aria-label={s ? 'Zrušit zhlédnuto' : 'Označit jako zhlédnuté'}>{s ? '\u2713\uFE0E' : ''}</button>
                  <span className={`kf-shelf-k ${series ? 's' : ''}`}>{series ? 'Seriál' : 'Film'}</span>
                  {isOwn && <button type="button" className="kf-shelf-x" onClick={() => remove(it.id)} aria-label="Odstranit ze seznamu">×</button>}
                </div>
                <Link href={`/movie/${it.movie.slug}`}><b>{it.movie.title}</b></Link>
                <small>{it.movie.year}</small>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
