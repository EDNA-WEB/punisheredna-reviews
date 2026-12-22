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

function Lead({ s }: { s: EdStory }) {
  return (
    <Link href={s.href} className="group block">
      <div className="relative">
        <EdImg src={s.image} className="aspect-[16/9]" eager />
        <span className="absolute left-1/2 -translate-x-1/2 -top-3.5 bg-white p-[3px] border border-[color:var(--ed-ink)]">
          <span className="block border border-[color:var(--ed-ink)] px-3 py-1 ed-serif text-[13px] uppercase tracking-[.14em]">Hlavní zpráva</span>
        </span>
      </div>
      <div className="text-center px-2 sm:px-8">
        <Kicker className="mt-5 inline-block">{s.kicker}</Kicker>
        <h1 className="ed-display text-[30px] sm:text-[44px] leading-[1.08] mt-2 group-hover:text-[color:var(--ed-red)] transition-colors">{s.title}</h1>
        {s.dek && <p className="ed-serif text-[18px] sm:text-[20px] leading-[1.45] text-[color:var(--ed-text)] mt-3">{s.dek}</p>}
        <Byline author={s.author} date={s.date} className="mt-4" />
      </div>
    </Link>
  );
}

function Feed({ items }: { items: EdStory[] }) {
  return (
    <aside aria-label="Nejnovější">
      <h2 className="ed-display text-[26px] uppercase tracking-[.01em] pb-2">Nejnovější</h2>
      <ol>
        {items.map((s) => (
          <li key={s.href} className="py-3.5 border-b border-dotted border-[#999] first:pt-1">
            <Link href={s.href} className="group block">
              <div className="flex items-center gap-2">
                <Kicker>{s.kicker}</Kicker>
                {s.time && <span className="ed-sans text-[11.5px] font-semibold text-[color:var(--ed-muted)] uppercase">{s.time}</span>}
              </div>
              <h3 className="ed-serif text-[17px] leading-[1.3] mt-1 group-hover:text-[color:var(--ed-red)] transition-colors">{s.title}</h3>
            </Link>
          </li>
        ))}
      </ol>
      <Link href="/novinky" className="mt-4 flex items-center justify-center h-11 border border-[color:var(--ed-ink)] ed-sans text-[12px] font-bold uppercase tracking-[.12em] hover:bg-[color:var(--ed-ink)] hover:text-white transition-colors">
        Všechny zprávy
      </Link>
    </aside>
  );
}

export default function EdHome({ d }: { d: EdHomeData }) {
  return (
    <div className="ed bg-white text-[color:var(--ed-ink)]">
      {d.trending.length > 0 && (
        <div className="bg-[color:var(--ed-tint)] border-b border-[color:var(--ed-rule)]">
          <div className={ED_WRAP}>
          <div className="grid sm:grid-cols-3 sm:-mx-6 divide-y sm:divide-y-0 sm:divide-x divide-dotted divide-[#999]">
            {d.trending.map((t) => (
              <Link key={t.href} href={t.href} className="group block py-4 sm:px-6">
                <Kicker>{t.kicker}</Kicker>
                <div className="ed-sans text-[14.5px] font-bold leading-snug mt-1 group-hover:text-[color:var(--ed-red)]">{t.title}</div>
              </Link>
            ))}
          </div>
          </div>
        </div>
      )}

      <div className={`${ED_WRAP} pt-10`}>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_330px] gap-10 lg:gap-0">
          <div className="lg:pr-10 lg:border-r border-[color:var(--ed-rule)] min-w-0">
            {d.lead && <Lead s={d.lead} />}
            {d.stories.length > 0 && (
              <div className="mt-10 pt-8 border-t border-dotted border-[#999] grid sm:grid-cols-3 sm:-mx-5 sm:divide-x divide-dotted divide-[#999] gap-y-8">
                {d.stories.map((s) => (
                  <Link key={s.href} href={s.href} className="group block sm:px-5">
                    <Kicker>{s.kicker}</Kicker>
                    <EdImg src={s.image} className="aspect-[3/2] mt-2" />
                    <h3 className="ed-display text-[22px] leading-[1.15] mt-3 group-hover:text-[color:var(--ed-red)] transition-colors">{s.title}</h3>
                    {s.dek && <p className="ed-sans text-[14px] leading-relaxed text-[color:var(--ed-text)] mt-2 line-clamp-3">{s.dek}</p>}
                    <Byline author={s.author} date={s.date} className="mt-3" />
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="lg:pl-10 min-w-0">
            <Feed items={d.feed} />
          </div>
        </div>

        {d.reviews.length > 0 && (
          <section className="mt-16" aria-label="Recenze">
            <SectionHead title="Recenze" sub="Verdikty našeho kritika — bez obalu" href="/recenzie" linkLabel="Všechny recenze" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 lg:gap-x-0 gap-y-10 lg:-mx-6 lg:divide-x divide-dotted divide-[#999]">
              {d.reviews.map((r) => (
                <Link key={r.href} href={r.href} className="group block lg:px-6 min-w-0">
                  <EdImg src={r.image} className="aspect-[2/3]" />
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Kicker>Recenze</Kicker>
                    <span className="ed-sans text-[12px] font-bold text-[color:var(--ed-muted)]">{r.meta}</span>
                  </div>
                  <h3 className="ed-display text-[23px] leading-[1.12] mt-1.5 group-hover:text-[color:var(--ed-red)] transition-colors">{r.title}</h3>
                  <div className="mt-2 flex items-center gap-2.5">
                    <Stars score10={r.score10} size={17} />
                    <span className="ed-sans text-[13px] font-bold">{r.score10}/10</span>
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
