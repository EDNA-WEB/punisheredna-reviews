import Marquee from './Marquee';
import Link from 'next/link';
import { ED_WRAP, EdImg, Kicker, SectionHead, Byline } from './ui';
import ReturnMeter from '@/components/kf/ReturnMeter';
import { RETURN_NOTE, type ReturnStatus } from '@/lib/kfReturn';

// ---------------------------------------------------------------------------
// Titulná strana KrálFilmu.cz (schválené návrhy, december 2026):
// Premiéra (hero) · Nejnovější + Box Office s návratnosťou · Trailery týdne ·
// Brzy v kinech (č. 4, odpočet) · Žebříček týdne (pódium, variácia č. 4).
// ---------------------------------------------------------------------------

export type EdStory = { href: string; kicker: string; title: string; dek?: string | null; image: string | null; poster?: string | null; author?: string | null; date: string; time?: string | null };
export type EdReviewCard = { href: string; title: string; image: string | null; score10: number; verdict: string; author: string; meta: string };
export type EdPoster = { href: string; title: string; image: string | null; meta?: string | null; badge?: string | null; date?: string };
export type EdVideo = { href: string; title: string; image: string | null };
export type EdBox = { rank: number; title: string; href: string; poster: string | null; weekend: string; total: string; weeks: number | null; ret: ReturnStatus | null };

export type EdHomeData = {
  trending: { href: string; kicker: string; title: string }[];
  lead: EdStory | null;
  feed: EdStory[];
  stories: EdStory[];
  reviews: EdReviewCard[];
  videos: EdVideo[];
  boxOffice: { label: string; items: EdBox[] } | null;
  premieres: EdPoster[];
  top10: EdPoster[];
};

function daysUntil(iso?: string) {
  if (!iso) return null;
  const now = new Date();
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(iso);
  const b = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((b - a) / 86400000);
}
const countdown = (n: number | null) => (n === null ? null : n <= 0 ? 'V kinech' : n === 1 ? 'Zítra' : n < 5 ? `Za ${n} dny` : `Za ${n} dní`);

export default function EdHome({ d }: { d: EdHomeData }) {
  const highlights = d.lead ? [d.lead, ...d.stories] : d.feed.slice(0, 4);
  const podium = d.top10.slice(0, 3);
  const rest = d.top10.slice(3, 10);
  return (
    <div className="ed edition">
      <Marquee items={highlights} />
      <div className={ED_WRAP}>
        {!!(d.feed.length || d.boxOffice) && (
          <div className="bulletin">
            {!!d.feed.length && (
              <section>
                <SectionHead title="Nejnovější" href="/novinky" linkLabel="Všechny novinky" />
                {d.feed.map((s) => (
                  <Link className="dispatch group" key={s.href} href={s.href}>
                    <EdImg src={s.image} className="aspect-video" />
                    <div>
                      <Kicker>{s.kicker}</Kicker>
                      <h3>{s.title}</h3>
                      <Byline author={s.author} date={s.date || s.time} />
                    </div>
                  </Link>
                ))}
              </section>
            )}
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
                      <small>{b.weekend} víkend · {b.weeks === 1 ? 'nová premiéra' : `${b.weeks}. týden`}</small>
                      {b.ret && <ReturnMeter r={b.ret} compact />}
                    </div>
                  </Link>
                ))}
                <p className="kf-hbo-note">{RETURN_NOTE}</p>
                <Link href="/box-office" className="kf-hbo-more">Celý žebříček ›</Link>
              </aside>
            )}
          </div>
        )}
      </div>

      {d.videos.length > 0 && (
        <section className="mt-16 bg-[#111] text-white" aria-label="Trailery">
          <div className={`${ED_WRAP} py-12`}>
            <div className="text-center">
              <h2 className="ed-display text-[34px]">Trailery týdne</h2>
              <p className="ed-sans text-[14.5px] text-white/60 mt-1">Nejnovější upoutávky, které stojí za pozornost</p>
            </div>
            <div className="mt-8 grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6">
              <a href={d.videos[0].href} className="group block">
                <div className="relative">
                  <EdImg src={d.videos[0].image} className="aspect-[16/9]" />
                  <span className="absolute left-5 bottom-5 w-16 h-16 rounded-full bg-[color:var(--ed-red)] text-[#101018] inline-flex items-center justify-center pl-1 group-hover:scale-105 transition-transform">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
                    </svg>
                  </span>
                </div>
                <h3 className="ed-display text-[24px] mt-4 group-hover:underline underline-offset-4 decoration-1">{d.videos[0].title}</h3>
              </a>
              <div className="grid gap-5">
                {d.videos.slice(1, 4).map((v) => (
                  <a key={v.href + v.title} href={v.href} className="group grid grid-cols-[150px_minmax(0,1fr)] sm:grid-cols-[170px_minmax(0,1fr)] gap-4 items-center">
                    <div className="relative">
                      <EdImg src={v.image} className="aspect-[16/9]" />
                      <span className="absolute left-2 bottom-2 w-8 h-8 rounded-full bg-[color:var(--ed-red)] text-[#101018] inline-flex items-center justify-center pl-0.5">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
                        </svg>
                      </span>
                    </div>
                    <h3 className="ed-sans font-bold text-[16px] leading-snug group-hover:underline underline-offset-4 decoration-1">{v.title}</h3>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className={ED_WRAP}>
        {d.premieres.length > 0 && (
          <section className="mt-16" aria-label="Brzy v kinech">
            <SectionHead title="Brzy v kinech" sub="Premiéry, které si nenechte ujít" href="/kino" />
            <div className="kf-soon">
              {d.premieres.slice(0, 4).map((p) => {
                const cd = countdown(daysUntil(p.date));
                return (
                  <Link key={p.href} href={p.href} className="kf-soon-card group">
                    <EdImg src={p.image} className="p" />
                    <div className="kf-soon-info">
                      {cd && <span className="kf-soon-cd">{cd}</span>}
                      <h3>{p.title}</h3>
                      <small>{[p.badge, p.meta].filter(Boolean).join(' · ')}</small>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {podium.length >= 3 && (
          <section className="mt-16" aria-label="Žebříček týdne">
            <SectionHead title="Žebříček týdne" sub="Co právě nejvíc sledují čtenáři KrálFilmu" href="/rebricky" />
            <div className="kf-pod">
              {[podium[1], podium[0], podium[2]].map((t) => {
                const rank = d.top10.indexOf(t) + 1;
                return (
                  <Link key={t.href} href={t.href} className={`kf-pod-card r${rank}`}>
                    <EdImg src={t.image} className="p" />
                    <span className="kf-pod-rank">{rank}</span>
                    <div className="kf-pod-info">
                      <b>{t.title}</b>
                      <small>{[t.meta, t.badge].filter(Boolean).join(' · ')}</small>
                    </div>
                  </Link>
                );
              })}
            </div>
            {rest.length > 0 && (
              <ol className="kf-pod-rest">
                {rest.map((t, i) => (
                  <li key={t.href}>
                    <Link href={t.href}>
                      <span>{i + 4}</span>
                      <EdImg src={t.image} className="p" />
                      <b>{t.title}</b>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
