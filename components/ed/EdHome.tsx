import Streaming from '@/components/ed/Streaming';
import MostRead from './MostRead';
import Link from 'next/link';
import {noteEN} from '@/lib/englishLabels';
import Briefing from './Briefing';
import Marquee from './Marquee';
import { EdImg } from './ui';
import PremiereRail from './PremiereRail';
import LiveTrailers from './LiveTrailers';
import ReturnMeter from '@/components/kf/ReturnMeter';
import { RETURN_NOTE, type ReturnStatus } from '@/lib/kfReturn';
import s from './Magazine.module.css';

export type EdStory = { at?:number;comments: number; href: string; kicker: string; title: string; dek?: string | null; image: string | null; poster?: string | null; author?: string | null; date: string; time?: string | null };
export type EdPoster = { href: string; title: string; image: string | null; meta?: string | null; badge?: string | null; date?: string };
export type EdVideo = { youtubeId: string; href: string; title: string; image: string | null };
export type EdBox = { rank: number; title: string; href: string; poster: string | null; weekend: string; total: string; weeks: number | null; ret: ReturnStatus | null };

export type EdHomeData = {
  popularDay?: { href:string;title:string }[];
  popularMonth?: { href:string;title:string }[];
  popular: { href: string; title: string }[];
  lead: EdStory | null;
  feed: EdStory[];
  stories: EdStory[];
  videos: EdVideo[];
  boxOffice: { label: string; items: EdBox[] } | null;
  premieres: EdPoster[];
  chartDate?:string|null;
  top10: (EdPoster & {rank?:number;move?:number|null})[];
};

export default function EdHome({ d,en=false }: { d: EdHomeData;en?:boolean }) {
  return (
    <div className={`ed ${s.home}`}>
      <div className={s.wrap}>
        {d.lead ? <Marquee en={en} items={[d.lead, ...d.stories]} latest={d.feed.slice(0, 4)} /> : <h1>KrálFilmu.cz</h1>}
        {d.feed.length > 8 && <Briefing en={en} stories={d.feed} />}
      </div>
      <LiveTrailers en={en} initial={d.videos} />
      <div className={s.wrap}>
        {!!d.premieres.length && <PremiereRail en={en} items={d.premieres} />}
          {(d.popular.length > 0 || !!d.popularMonth?.length || d.boxOffice) && <div className={s.columns}>
            {(d.popular.length>0||!!d.popularMonth?.length)&&<MostRead en={en} day={d.popularDay||[]} week={d.popular} month={d.popularMonth||[]}/>}
            {d.boxOffice && (
              <aside className={s.box} aria-label="Box Office">
                <div className={s.boxTitle}>
                  <h2>Box Office</h2>
                  <span>{d.boxOffice.label}</span>
                </div>
                {d.boxOffice.items.map((b) => (
                  <Link key={b.rank} href={b.href} className={s.gross}>
                    <span className={s.rank}>{b.rank}</span>
                    <EdImg src={b.poster} className={s.poster} />
                    <div className={s.amount}>
                      <b>{b.title}</b>
                      <small>{b.weekend} {en?'weekend':'víkend'} · {en?(b.weeks===1?'New release':b.weeks?'Week '+b.weeks:'USA'):b.weeks === 1 ? 'nová premiéra' : b.weeks ? `${b.weeks}. týden` : 'USA'}</small>
                      {b.ret && <ReturnMeter en={en} r={b.ret} compact />}
                    </div>
                  </Link>
                ))}
                <p className={s.note}>{en?noteEN:RETURN_NOTE}</p>
                <Link href={en?'/en/box-office':'/box-office'} className={s.more}>{en?'Full chart ›':'Celý žebříček ›'}</Link>
              </aside>
            )}
          </div>}
        <Streaming en={en}/>
        {!!d.top10.length && <section className={s.imdb}>
          <div className={s.chartHead}>
          <h2 className={s.heading}>{en?'Popular on IMDb':'Populární na IMDb'}</h2>
          {d.chartDate&&<time dateTime={d.chartDate} data-stale={Date.now()-Date.parse(d.chartDate)>86400000}>
            {en?'Checked':'Ověřeno'} {new Date(d.chartDate).toLocaleString(en?'en-GB':'cs-CZ',{timeZone:'Europe/Prague',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
          </time>}
          </div>
          <div className={s.chart}>
            {d.top10.map((p, i) => (
              <Link key={p.href} href={p.href}>
                <span className={s.position}>{String(p.rank??i+1).padStart(2,'0')}
                  <em data-dir={p.move==null?'new':p.move>0?'up':p.move<0?'down':'same'}>
                    {p.move==null?(en?'NEW':'NOVÉ'):p.move>0?'↑ '+p.move:p.move<0?'↓ '+Math.abs(p.move):'–'}
                  </em>
                </span>
                <EdImg src={p.image} className={s.poster} />
                <div><b>{p.title}</b><small>{p.meta}</small></div>{p.badge&&<b className={s.score} title={en?"KrálFilmu rating":"Hodnocení KrálFilmu"}>{p.badge}</b>}
              </Link>
            ))}
          </div>
        </section>}
      </div>
    </div>
  );
}
