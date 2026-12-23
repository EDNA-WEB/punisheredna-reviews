'use client';

import Link from 'next/link';
import { useState } from 'react';
import { EdImg } from './ui';
import type { EdStory } from './EdHome';

export default function Marquee({ items }: { items: EdStory[] }) {
  const [index, select] = useState(0);
  const current = items[index] || items[0];
  if (!current) return null;
  return (
    <section className="premiere" aria-label="Hlavní zprávy">
      <div className="frame">
        <Link className="feature group" href={current.href} key={current.href}>
          <EdImg src={current.image} eager className="still absolute" />
          <div className="caption" aria-live="polite">
            <strong>{current.kicker}</strong>
            <h1>{current.title}</h1>
            {current.dek && <p className="line-clamp-2">{current.dek}</p>}
            <div className="credit"><b className="mq-more">Číst dál <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg></b> {[current.author,current.date].filter(Boolean).join(' · ')}</div>
          </div>
        </Link>
        {items.length > 1 && <div className="reel">
          {items.map((item,i) => (
            <button type="button" key={item.href} aria-pressed={item === current}
              onClick={() => select(i)} aria-label={item.title}>
              <span>0{i+1}</span>
              <EdImg src={item.image} className="thumb" />
              <b className="line-clamp-3">{item.title}</b>
            </button>
          ))}
        </div>}
      </div>
    </section>
  );
}
