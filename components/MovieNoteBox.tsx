'use client';

import { useState } from 'react';

export default function MovieNoteBox({ movieId, initialBody }: { movieId: string; initialBody: string }) {
  const [text, setText] = useState(initialBody);
  const [saved, setSaved] = useState(true);
  const [loading, setLoading] = useState(false);

  async function save() {
    setLoading(true);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieId, body: text })
      });
      if (!res.ok) throw new Error();
      setSaved(true);
    } catch {
      alert('Uložení poznámky se nezdařilo. Zkus to prosím znovu.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kf-side-box kf-note">
      <h4>Soukromá poznámka</h4>
      <p className="kf-note-sub">Vidíte ji jen vy.</p>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder="Co si chcete k filmu zapamatovat…"
        maxLength={2000}
        rows={3}
      />
      <div className="kf-note-ft">
        <small>{text.length} / 2000</small>
        <button type="button" onClick={save} disabled={loading || saved} className={saved && text ? 'ok' : ''}>
          {loading ? 'Ukládám…' : saved ? (text ? 'Uloženo' : 'Uložit') : 'Uložit poznámku'}
        </button>
      </div>
    </div>
  );
}
