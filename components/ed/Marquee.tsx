import Link from 'next/link';
import type { EdStory } from './EdHome';
import s from './Magazine.module.css';

export default function Marquee({ items }: { items: EdStory[] }) {
  if (!items.length) return null;
  return (
    <section className={s.hero} aria-label="Hlavní zprávy">
      {items.map((story, i) => (
        <Link key={story.href} href={story.href}>
          {story.image && <img src={story.image} alt="" fetchPriority={i ? 'auto' : 'high'} />}
          <div>
            {i === 0 ? <>
              <strong>{story.kicker}</strong>
              <h1>{story.title}</h1>
              <small>{[story.author, story.date].filter(Boolean).join(' · ')}</small>
            </> : <h2>{story.title}</h2>}
          </div>
        </Link>
      ))}
    </section>
  );
}
