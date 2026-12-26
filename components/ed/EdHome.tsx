import Link from 'next/link';
import Marquee from './Marquee';
import { EdImg } from './ui';
import TrailerButton from '../article/TrailerButton';
import ReturnMeter from '@/components/kf/ReturnMeter';
import { RETURN_NOTE, type ReturnStatus } from '@/lib/kfReturn';
import s from './Magazine.module.css';

export type EdStory = { href: string; kicker: string; title: string; dek?: string | null; image: string | null; poster?: string | null; author?: string | null; date: string; time?: string | null };
export type EdPoster = { href: string; title: string; image: string | null; meta?: string | null; badge?: string | null; date?: string };
export type EdVideo = { youtubeId: string; href: string; title: string; image: string | null };
export type EdBox = { rank: number; title: string; href: string; poster: string | null; weekend: string; total: string; weeks: number | null; ret: ReturnStatus | null };

export type EdHomeData = {
  popular: { href: string; title: string }[];
  lead: EdStory | null;
  feed: EdStory[];
  stories: EdStory[];
  videos: EdVideo[];
  boxOffice: { label: string; items: EdBox[] } | null;
  premieres: EdPoster[];
  top10: EdPoster[];
};

export default function EdHome({ d }: { d: EdHomeData }) {
  return (
    <div className={`ed edition ${s.home}`}>
      <div className={s.wrap}>
        <Marquee items={d.lead ? [d.lead, ...d.stories] : []} />
        {!d.lead && <h1>KrálFilmu.cz</h1>}
        <div className={s.columns}>
          {d.feed.length > 0 && (
            <section>
              <h2 className={s.heading}>Nejnovější</h2>
              {d.feed.map(story => (
                <Link key={story.href} href={story.href} className={s.story}>
                  <EdImg src={story.image} className={s.thumb} />
                  <div>
                    <strong>{story.kicker}</strong>
                    <h3>{story.title}</h3>
                    {story.dek && <p>{story.dek}</p>}
                    <small>{[story.author, story.date].filter(Boolean).join(' · ')}</small>
                  </div>
                </Link>
              ))}
              <Link className={s.more} href="/novinky">Všechny novinky →</Link>
            </section>
          )}
          {(d.popular.length > 0 || d.boxOffice) && <div>
            {d.popular.length > 0 && <section>
              <h2 className={s.heading}>Nejčtenější</h2>
              {d.popular.map((item, i) => (
                <Link className={s.popular} href={item.href} key={item.href}>
                  <span>0{i + 1}</span>{item.title}
                </Link>
              ))}
            </section>}
            {d.boxOffice && (
              <aside className="kf-hbo" aria-label="Box Office">
                <div className="kf-hbo-head">
                  <h2>Box Office</h2>
                  <span>{d.boxOffice.label}</span>
                </div>
                {d.boxOffice.items.map((b) => (
                  <Link key={b.rank} href={b.href} className="kf-hbo-row">
                    <span className="n">{b.rank}</span>
                    <EdImg src={b.poster} className="p" />
                    <div className="t">
                      <b>{b.title}</b>
                      <small>{b.weekend} víkend · {b.weeks === 1 ? 'nová premiéra' : b.weeks ? `${b.weeks}. týden` : 'USA'}</small>
                      {b.ret && <ReturnMeter r={b.ret} compact />}
                    </div>
                  </Link>
                ))}
                <p className="kf-hbo-note">{RETURN_NOTE}</p>
                <Link href="/box-office" className="kf-hbo-more">Celý žebříček ›</Link>
              </aside>
            )}
          </div>}
        </div>
      </div>
      {!!d.videos.length && <section className={s.trailers}>
        <div className={s.wrap}>
          <h2 className={s.heading}>Trailery</h2>
          <div className={s.clips}>
            {d.videos.map(v => (
              <div key={v.youtubeId + v.title}>
                <TrailerButton youtubeId={v.youtubeId} title={v.title} className={s.play}>
                  <EdImg src={v.image} className={s.preview} />
                  <span aria-hidden="true">▶</span>
                </TrailerButton>
                <a href={v.href}>{v.title}</a>
              </div>
            ))}
          </div>
        </div>
      </section>}
      <div className={s.wrap}>
        {!!d.premieres.length && <section>
          <h2 className={s.heading}><Link href="/kino">Brzy v kinech →</Link></h2>
          <div className={s.posters}>
            {d.premieres.map(p => (
              <Link key={p.href} href={p.href}>
                <EdImg src={p.image} className={s.poster} />
                <b>{p.title}</b><small>{[p.badge, p.meta].filter(Boolean).join(' · ')}</small>
              </Link>
            ))}
          </div>
        </section>}
        {!!d.top10.length && <section>
          <h2 className={s.heading}>Populární na IMDb</h2>
          <div className={s.chart}>
            {d.top10.map((p, i) => (
              <Link key={p.href} href={p.href}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                <EdImg src={p.image} className={s.poster} />
                <b>{p.title}</b><small>{p.badge}</small>
              </Link>
            ))}
          </div>
        </section>}
      </div>
    </div>
  );
}
