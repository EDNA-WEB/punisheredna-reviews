import Marquee from './Marquee';
import Link from 'next/link';
import { ED_WRAP, EdImg, Kicker, Stars, SectionHead, Byline } from './ui';

// ---------------------------------------------------------------------------
// Titulná strana magazínu KrálFilmu.cz.
// Sekcie sa vykreslia len vtedy, keď majú obsah.
// ---------------------------------------------------------------------------

export type EdStory = { href: string; kicker: string; title: string; dek?: string | null; image: string | null; author?: string | null; date: string; time?: string | null };
export type EdReviewCard = { href: string; title: string; image: string | null; score10: number; verdict: string; author: string; meta: string };
export type EdPoster = { href: string; title: string; image: string | null; meta?: string | null; badge?: string | null };
export type EdVideo = { href: string; title: string; image: string | null };
export type EdBox = { rank: number; title: string; weekend: string; total: string; weeks: number | null };

export type EdHomeData = {
  trending: { href: string; kicker: string; title: string }[];
  lead: EdStory | null;
  feed: EdStory[]; // „Nejnovější“ — zprávy aj recenzie podľa času
  stories: EdStory[]; // tri články pod hlavnou zprávou
  reviews: EdReviewCard[];
  videos: EdVideo[];
  boxOffice: { label: string; items: EdBox[] } | null;
  premieres: EdPoster[];
  top10: EdPoster[];
};

export default function EdHome({ d }: { d: EdHomeData }) {
  const highlights = d.lead ? [d.lead, ...d.stories] : d.feed.slice(0,4);
  return (
    <div className="ed edition">
      <Marquee items={highlights} />
      <div className={ED_WRAP}>
        {!!(d.feed.length || d.trending.length) && <div className="bulletin">
          {!!d.feed.length && <section>
            <SectionHead title="Nejnovější" href="/novinky" linkLabel="Všechny zprávy" />
            {d.feed.map(s => (
              <Link className="dispatch group" key={s.href} href={s.href}>
                <EdImg src={s.image} className="aspect-video" />
                <div>
                  <Kicker>{s.kicker}</Kicker>
                  <h3>{s.title}</h3>
                  <Byline author={s.author} date={s.time || s.date} />
                </div>
              </Link>
            ))}
          </section>}
          {!!d.trending.length && <aside>
            <h2>V kurzu ↗</h2>
            {d.trending.map((t,i) => (
              <Link key={t.href} href={t.href}>
                <span>0{i+1}</span><div><Kicker>{t.kicker}</Kicker><h3>{t.title}</h3></div>
              </Link>
            ))}
          </aside>}
        </div>}

        {d.reviews.length > 0 && (
          <section className="mt-16" aria-label="Recenze">
            <SectionHead title="Recenze" sub="Verdikty našeho kritika — bez obalu" href="/recenzie" linkLabel="Všechny recenze" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 lg:gap-x-0 gap-y-10 lg:-mx-6 lg:divide-x divide-dotted divide-[#999]">
              {d.reviews.map((r) => (
                <Link key={r.href} href={r.href} className="group block lg:px-6 min-w-0">
                  <div className="cover"><EdImg src={r.image} className="aspect-[2/3]" /><b>{r.score10}<small>/10</small></b></div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Kicker>Recenze</Kicker>
                    <span className="ed-sans text-[12px] font-bold text-[color:var(--ed-muted)]">{r.meta}</span>
                  </div>
                  <h3 className="ed-display text-[23px] leading-[1.12] mt-1.5 group-hover:text-[color:var(--ed-red)] transition-colors">{r.title}</h3>
                  <div className="mt-2 flex items-center gap-2.5">
                    <Stars score10={r.score10} size={17} />
                    
                  </div>
                  <p className="ed-serif italic text-[16px] leading-[1.45] text-[color:var(--ed-text)] mt-2.5 line-clamp-3">„{r.verdict}“</p>
                  <Byline author={r.author} className="mt-3" />
                </Link>
              ))}
            </div>
          </section>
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
                  <span className="absolute left-5 bottom-5 w-16 h-16 rounded-full bg-[color:var(--ed-red)] text-white inline-flex items-center justify-center pl-1 group-hover:scale-105 transition-transform">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
                    </svg>
                  </span>
                </div>
                <h3 className="ed-display text-[24px] mt-4 group-hover:underline underline-offset-4 decoration-1">{d.videos[0].title}</h3>
              </a>
              <div className="grid gap-5">
                {d.videos.slice(1, 4).map((v) => (
                  <a key={v.href + v.title} href={v.href} className="group grid grid-cols-[170px_minmax(0,1fr)] gap-4 items-center">
                    <div className="relative">
                      <EdImg src={v.image} className="aspect-[16/9]" />
                      <span className="absolute left-2 bottom-2 w-8 h-8 rounded-full bg-[color:var(--ed-red)] inline-flex items-center justify-center pl-0.5">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
                        </svg>
                      </span>
                    </div>
                    <h3 className="ed-serif text-[17px] leading-snug group-hover:underline underline-offset-4 decoration-1">{v.title}</h3>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className={`${ED_WRAP}`}>
        {(d.boxOffice || d.premieres.length > 0) && (
          <div className="mt-16 grid lg:grid-cols-[minmax(0,1fr)_400px] gap-12">
            {d.premieres.length > 0 && (
              <section aria-label="Brzy v kinech" className="min-w-0">
                <SectionHead title="Brzy v kinech" sub="Premiéry, které si nenechte ujít" href="/kino" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-7">
                  {d.premieres.slice(0, 4).map((p) => (
                    <Link key={p.href} href={p.href} className="group block min-w-0">
                      <EdImg src={p.image} className="aspect-[2/3]" />
                      {p.badge && <div className="ed-sans text-[11.5px] font-bold uppercase tracking-[.08em] text-[color:var(--ed-red)] mt-2.5">{p.badge}</div>}
                      <h3 className="ed-serif text-[16px] leading-snug mt-0.5 group-hover:text-[color:var(--ed-red)]">{p.title}</h3>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {d.boxOffice && (
              <section aria-label="Box Office" className="min-w-0">
                <SectionHead title="Box Office" sub={d.boxOffice.label} />
                <table className="w-full ed-sans text-[14px]">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-[.1em] text-[color:var(--ed-muted)] border-b-2 border-[color:var(--ed-ink)]">
                      <th className="text-left font-bold py-2 w-8">#</th>
                      <th className="text-left font-bold py-2">Film</th>
                      <th className="text-right font-bold py-2">Víkend</th>
                      <th className="text-right font-bold py-2 pl-3">Celkem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.boxOffice.items.map((b) => (
                      <tr key={b.rank} className="border-b border-dotted border-[#999]">
                        <td className="py-3 ed-display text-[20px] text-[color:var(--ed-red)]">{b.rank}</td>
                        <td className="py-3 pr-2">
                          <div className="font-bold leading-tight">{b.title}</div>
                          <div className="text-[12px] text-[color:var(--ed-muted)]">{b.weeks === 1 ? 'Nová premiéra' : `${b.weeks}. týden`}</div>
                        </td>
                        <td className="py-3 text-right font-bold tabular-nums whitespace-nowrap">{b.weekend}</td>
                        <td className="py-3 text-right tabular-nums text-[color:var(--ed-muted)] pl-3 whitespace-nowrap">{b.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        )}

        {d.top10.length > 0 && (
          <section className="mt-16" aria-label="Žebříček">
            <SectionHead title="Žebříček týdne" sub="Co právě nejvíc sledují čtenáři KrálFilmu" href="/top-10" />
            <ol className="grid grid-cols-2 sm:grid-cols-5 gap-x-6 gap-y-5">
              {d.top10.slice(0, 10).map((t, i) => (
                <li key={t.href}>
                  <Link href={t.href} className="group flex items-center gap-3 py-1">
                    <span className="ed-display text-[34px] leading-none w-9 text-right text-[color:var(--ed-red)]">{i + 1}</span>
                    <EdImg src={t.image} className="w-[46px] aspect-[2/3] flex-none" />
                    <span className="ed-serif text-[15px] leading-snug group-hover:text-[color:var(--ed-red)]">{t.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
