'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { EdStory } from './EdHome';
import { EdImg } from './ui';
import s from './Magazine.module.css';

const pageSize = 6;
export default function Briefing({ stories }: { stories: EdStory[] }) {
  const [limit, setLimit] = useState(pageSize);
  const [query, setQuery] = useState('');
  const [discussion, setDiscussion] = useState(false);
  const normalized = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const term = normalized(query.trim());
  const list = stories.filter(x => normalized([x.title, x.author, x.kicker, x.dek].join(' ')).includes(term));
  if (discussion) list.sort((a,b) => b.comments - a.comments);
  return (
    <details className={s.archive}>
      <summary>Prohledat poslední zprávy</summary>
      <div className={s.filters}>
        <h2 className={s.heading}>Novinky</h2>
        <input type="search" value={query} aria-label="Hledat v posledních novinkách" placeholder="Filtrovat zprávy…" onChange={e => { setQuery(e.target.value); setLimit(pageSize); }} />
        <select aria-label="Řazení zpráv" value={discussion ? 'comments' : 'date'} onChange={e => { setDiscussion(e.target.value === 'comments'); setLimit(pageSize); }}>
          <option value="date">Nejnovější</option>
          <option value="comments">Nejvíc komentářů</option>
        </select>
      </div>
      <div aria-live="polite">
        {list.slice(0, limit).map(story => (
          <Link key={story.href} href={story.href} className={s.story}>
            {story.image && <EdImg src={story.image} className={s.thumb} />}
            <div>
              <strong>{story.kicker}</strong>
              <h3>{story.title}</h3>
              <small>{[story.author, story.date].filter(Boolean).join(' · ')} · Diskuze ({story.comments})</small>
            </div>
          </Link>
        ))}
        {!list.length && <p>V posledních zprávách jsme nic nenašli. <button className={s.more} onClick={() => setQuery('')}>Zrušit filtr</button></p>}
      </div>
      {list.length > limit && <button className={s.more} onClick={() => setLimit(limit + pageSize)}>Další zprávy ↓</button>}
      <Link className={s.more} href="/novinky">Všechny novinky →</Link>
    </details>
  );
}
