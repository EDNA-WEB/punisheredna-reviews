import SwipeRail from './SwipeRail';
import Link from 'next/link';
import type { EdStory } from './EdHome';
import s from './Magazine.module.css';

export default function Marquee({ items, latest,en=false,mixed=false }: { en?:boolean;mixed?:boolean;items: EdStory[]; latest: EdStory[] }) {
  const [lead, ...also] = items;
  if (!lead) return null;
  return (
    <section className={s.hero} aria-label={en?'Spotlight':'Hlavní zprávy'}>
      <div className={s.spot}>
        <Link href={lead.href} className={s.big}>
          {lead.image && <img src={lead.image} alt="" fetchPriority="high" />}
          <h1>{lead.title}</h1>
        </Link>
        {!!latest.length && <aside>
          <h2 className={s.rule}>{en?mixed?'Spotlight':'Latest':'Nejnovější'}</h2>
          <div className={s.latest}>
            {latest.map(item => <Link href={item.href} key={item.href}>
              <div><small>{item.date}</small><h3>{item.title}</h3></div>
              {item.image && <img src={item.image} alt="" />}
            </Link>)}
          </div>
          <Link className={s.moreNews} href={en?mixed?'/en/movies':'/en/news':'/novinky'}>{en?mixed?'More movies →':'More news →':'Další novinky →'}</Link>
        </aside>}
      </div>
      {!!also.length && <SwipeRail en={en} count={also.length}>
        {also.map(item => (
          <Link href={item.href} key={item.href}>
            {item.image && <img src={item.image} alt="" />}
            <h2>{item.title}</h2>
          </Link>
        ))}
      </SwipeRail>}
    </section>
  );
}
