import Link from 'next/link';
import type { EdStory } from './EdHome';
import s from './Magazine.module.css';

export default function Marquee({ items }: { items: EdStory[] }) {
  const [lead, ...also] = items;
  if (!lead) return null;
  return (
    <section className={s.hero} aria-label="Hlavní zprávy">
      <Link href={lead.href} className={s.lead}>
        {lead.image && <img src={lead.image} alt="" fetchPriority="high" />}
        <div>
          <strong>{lead.kicker}</strong>
          <h1>{lead.title}</h1>
          {lead.dek && <p>{lead.dek}</p>}
          <small>{[lead.author, lead.date].filter(Boolean).join(' · ')}</small>
          <span>Číst článek →</span>
        </div>
      </Link>
      {!!also.length && <div className={s.also}>
        {also.map(item => (
          <Link href={item.href} key={item.href}>
            {item.image && <img src={item.image} alt="" />}
            <div><strong>{item.kicker}</strong><h2>{item.title}</h2></div>
          </Link>
        ))}
      </div>}
    </section>
  );
}
