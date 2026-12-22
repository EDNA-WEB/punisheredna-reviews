import Link from 'next/link';
import type React from 'react';
import { KrImg, Score } from '@/components/portal/bits';

// ---------------------------------------------------------------------------
// Nový profil filmu / seriálu KrálFilmu.cz v štýle recenzie filmového magazínu:
//  1) veľký obrázok s názvom v ňom, pod ním autor recenzie a dátum,
//  2) karta hodnotenia: plagát, žánre, skóre /10, verdikt, údaje, herci,
//     plusy / mínusy,
//  3) text recenzie, o filme, trailer, zprávy o filme,
//  4) bočný stĺpec: hodnotenie divákov, podobné tituly.
// Komponent dostáva hotové dáta (FilmProfileData) — loader je v lib/filmProfile.ts.
// ---------------------------------------------------------------------------

export type FilmProfileData = {
  slug: string;
  title: string;
  originalTitle: string | null;
  contentType: string; // 'Film' | 'Seriál'
  year: string | null;
  runtimeMinutes: number | null;
  genres: string[];
  countries: string[];
  poster: string | null;
  backdrop: string | null;
  synopsis: string | null;
  director: string[];
  screenplay: string[];
  cinematography: string[];
  music: string[];
  cast: { name: string; photo: string | null; role: string | null; slug?: string | null }[];
  facts: { label: string; value: string }[];
  trailer: { thumb: string | null; url: string } | null;
  critic: {
    author: string;
    authorAvatar: string | null;
    publishedAt: string; // už naformátované
    rating: number; // 0,5–5
    verdict: string; // jedna veta
    paragraphs: string[];
    pullQuote: string | null;
    pros: string[];
    cons: string[];
  } | null;
  audience: { percent: number; count: number; distribution: number[] /* 5★ → 1★, počty */ } | null;
  news: { slug: string; title: string; image: string | null; date: string }[];
  similar: { slug: string; title: string; year: string | null; poster: string | null; score: number | null }[];
  seasons: { number: number; episodes: number; year: string | null }[];
};

const runtime = (m: number | null) => (m ? `${Math.floor(m / 60)} h ${m % 60} min` : null);
const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');

function Names({ names }: { names: string[] }) {
  return <>{names.join(', ')}</>;
}

export function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-b-[3px] border-black pb-2">
      <h2 className="kr-h2 !text-[28px] sm:!text-[32px]">{children}</h2>
    </div>
  );
}

export default function FilmProfile({ f, main, side, actions }: { f: FilmProfileData; main?: React.ReactNode; side?: React.ReactNode; actions?: React.ReactNode }) {
  const c = f.critic;
  const kind = f.contentType === 'Seriál' ? 'Seriál' : 'Film';
  const totalVotes = f.audience ? f.audience.distribution.reduce((a, b) => a + b, 0) || 1 : 1;
  const rows: [string, React.ReactNode][] = [
    ...(f.facts.find((x) => x.label === 'Premiéra v ČR') ? [['Premiéra', f.facts.find((x) => x.label === 'Premiéra v ČR')!.value] as [string, React.ReactNode]] : []),
    ...(f.director.length ? [['Režie', <Names key="d" names={f.director} />] as [string, React.ReactNode]] : []),
    ...(f.screenplay.length ? [['Scénář', <Names key="s" names={f.screenplay} />] as [string, React.ReactNode]] : []),
    ...(f.cinematography.length ? [['Kamera', <Names key="k" names={f.cinematography} />] as [string, React.ReactNode]] : []),
    ...(f.music.length ? [['Hudba', <Names key="h" names={f.music} />] as [string, React.ReactNode]] : []),
    ...(f.runtimeMinutes ? [['Stopáž', runtime(f.runtimeMinutes)] as [string, React.ReactNode]] : []),
    ...(f.countries.length ? [['Země', f.countries.join(', ')] as [string, React.ReactNode]] : [])
  ];
  const extraFacts = f.facts.filter((x) => x.label !== 'Premiéra v ČR' && x.label !== 'Stopáž');

  return (
    <article className="max-w-[1080px] mx-auto px-4 sm:px-5 pt-4 sm:pt-5">
      {/* 1 — veľký obrázok s názvom */}
      <header>
        <div className="relative rounded-[4px] overflow-hidden">
          <KrImg src={f.backdrop || f.poster} alt={f.title} className="kr-shade aspect-[4/3] sm:aspect-[16/8]" />
          <div className="absolute left-0 right-0 bottom-0 p-4 sm:p-6">
            <div className="text-[12px] sm:text-[13px] font-bold uppercase tracking-[.06em] text-[color:var(--kr-gold)]">
              {[kind, f.year, f.genres.slice(0, 2).join(' / ')].filter(Boolean).join(' · ')}
            </div>
            <h1 className="kr-cond font-bold text-white text-[34px] sm:text-[56px] leading-[1.05] mt-1">
              {f.title}
              {c && <span className="text-[#d9d9d9] font-semibold"> | Recenze</span>}
            </h1>
            {f.originalTitle && f.originalTitle !== f.title && <div className="text-[14px] sm:text-[16px] text-[#ccc] mt-1">{f.originalTitle}</div>}
          </div>
        </div>

        {c && (
          <div className="flex items-center gap-3 py-4 border-b kr-line">
            {c.authorAvatar ? (
              <KrImg src={c.authorAvatar} className="w-11 h-11 rounded-full flex-none" />
            ) : (
              <span className="w-11 h-11 rounded-full flex-none flex items-center justify-center bg-black text-[color:var(--kr-gold)] kr-cond font-bold text-[17px]">{initials(c.author)}</span>
            )}
            <div className="text-[13.5px] leading-snug">
              <div>
                Autor <span className="font-bold underline underline-offset-2">{c.author}</span>
                <span className="hidden sm:inline text-[#bbb] mx-2">—</span>
                <span className="hidden sm:inline kr-muted">Publikováno {c.publishedAt}</span>
              </div>
              <div className="kr-muted text-[12.5px] mt-0.5">Filmový kritik KrálFilmu.cz<span className="sm:hidden"> · {c.publishedAt}</span></div>
            </div>
          </div>
        )}
        {actions && <div className="flex flex-wrap items-center gap-2.5 py-3 border-b kr-line">{actions}</div>}
      </header>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-10 mt-6">
        <div className="min-w-0">
          {/* 2 — karta hodnotenia */}
          <section className="border border-[#dcdbdb] rounded-[8px] overflow-hidden" aria-label="Hodnocení">
            <div className="p-4 sm:p-5 grid grid-cols-[96px_minmax(0,1fr)] sm:grid-cols-[130px_minmax(0,1fr)] gap-4 sm:gap-5">
              <KrImg src={f.poster} alt={f.title} className="aspect-[2/3] rounded-[4px]" />
              <div className="min-w-0">
                <h2 className="kr-cond font-bold text-[24px] sm:text-[30px] leading-[1.1]">{f.title}</h2>
                <div className="text-[13.5px] kr-muted mt-1">{f.genres.join(', ')}</div>
                {c ? (
                  <>
                    <div className="flex items-center gap-3 mt-3">
                      <Score stars={c.rating} className="!text-[26px] !px-3 !py-1.5" />
                      <span className="text-[12px] font-bold uppercase tracking-[.05em] leading-tight kr-muted">
                        Hodnocení
                        <br />
                        KrálFilmu
                      </span>
                    </div>
                    <p className="hidden sm:block text-[16px] leading-[1.5] font-medium mt-3">{c.verdict}</p>
                  </>
                ) : (
                  <div className="mt-3 text-[14px] kr-muted">Recenze se připravuje.</div>
                )}
              </div>
            </div>
            {c && <p className="sm:hidden px-4 -mt-1 pb-4 text-[15px] leading-[1.5] font-medium">{c.verdict}</p>}

            <dl className="border-t border-[#dcdbdb] px-4 sm:px-5 py-2 grid sm:grid-cols-2 sm:gap-x-8">
              {rows.map(([label, value]) => (
                <div key={label} className="flex gap-3 py-2 text-[14.5px] border-b border-[#eee] last:border-0 sm:[&:nth-last-child(2)]:border-0">
                  <dt className="w-[78px] flex-none font-bold">{label}</dt>
                  <dd className="min-w-0 text-[color:var(--kr-text)]">{value}</dd>
                </div>
              ))}
            </dl>

            {f.cast.length > 0 && (
              <div className="border-t border-[#dcdbdb] px-4 sm:px-5 py-4">
                <div className="text-[14.5px] font-bold">Hrají</div>
                <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
                  {f.cast.slice(0, 8).map((p) => (
                    <Link key={p.name} href={p.slug ? `/osobnost/${p.slug}` : `/recenzie?q=${encodeURIComponent(p.name)}`} className="group flex-none w-[84px] text-center">
                      {p.photo ? (
                        <KrImg src={p.photo} className="w-[64px] h-[64px] mx-auto rounded-full" />
                      ) : (
                        <span className="w-[64px] h-[64px] mx-auto rounded-full flex items-center justify-center bg-[#eee] kr-cond font-bold text-[20px] text-[#999]">{initials(p.name)}</span>
                      )}
                      <span className="block mt-1.5 text-[13px] font-bold leading-tight group-hover:underline">{p.name}</span>
                      {p.role && <span className="block text-[12px] kr-muted leading-tight mt-0.5">{p.role}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {c && (c.pros.length > 0 || c.cons.length > 0) && (
              <div className="border-t border-[#dcdbdb] grid sm:grid-cols-2">
                <div className="p-4 sm:p-5">
                  <div className="text-[14.5px] font-bold">Klady</div>
                  <ul className="mt-2 space-y-1.5">
                    {c.pros.map((p) => (
                      <li key={p} className="flex gap-2 text-[14.5px] leading-[1.45]">
                        <span className="flex-none w-5 h-5 mt-px rounded-full bg-[#1f9d3a] text-white text-[13px] font-bold flex items-center justify-center">+</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 sm:p-5 border-t sm:border-t-0 sm:border-l border-[#dcdbdb]">
                  <div className="text-[14.5px] font-bold">Zápory</div>
                  <ul className="mt-2 space-y-1.5">
                    {c.cons.map((p) => (
                      <li key={p} className="flex gap-2 text-[14.5px] leading-[1.45]">
                        <span className="flex-none w-5 h-5 mt-px rounded-full bg-[#d62a2a] text-white text-[13px] font-bold flex items-center justify-center">–</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>

          {/* 3 — text recenzie */}
          {c && (
            <section id="recenze" className="mt-8 text-[17px] sm:text-[18px] leading-[1.65] text-[color:var(--kr-text)] space-y-5" aria-label="Recenze">
              {c.paragraphs.map((p, i) => (
                <div key={i}>
                  {i === c.paragraphs.length - 1 && (
                    <h2 className="kr-cond font-bold text-[28px] sm:text-[34px] leading-[1.15] text-[color:var(--kr-ink)] mb-3 mt-8">Verdikt</h2>
                  )}
                  <p>{p}</p>
                  {i === 1 && c.pullQuote && (
                    <blockquote className="my-7 pl-5 border-l-[5px] border-[color:var(--kr-gold)]">
                      <p className="kr-cond font-bold text-[24px] sm:text-[28px] leading-[1.25] text-[color:var(--kr-ink)]">„{c.pullQuote}“</p>
                    </blockquote>
                  )}
                </div>
              ))}
            </section>
          )}

          {f.synopsis && (
            <section className="mt-12" aria-label="O filmu">
              <SectionHead>{kind === 'Seriál' ? 'O seriálu' : 'O filmu'}</SectionHead>
              <p className="text-[16.5px] leading-[1.65] text-[color:var(--kr-text)] mt-4">{f.synopsis}</p>
            </section>
          )}

          {f.trailer && (
            <section className="mt-12" aria-label="Trailer">
              <SectionHead>Trailer</SectionHead>
              <a href={f.trailer.url} target="_blank" rel="noopener noreferrer" className="group block mt-4 relative rounded-[4px] overflow-hidden">
                <KrImg src={f.trailer.thumb} className="aspect-[16/9]" />
                <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                  <span className="w-[70px] h-[70px] rounded-full bg-[color:var(--kr-gold)] text-black flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5.5v13l11-6.5z" />
                    </svg>
                  </span>
                </span>
              </a>
            </section>
          )}

          {f.news.length > 0 && (
            <section className="mt-12" aria-label="Zprávy">
              <SectionHead>Zprávy o {kind === 'Seriál' ? 'seriálu' : 'filmu'}</SectionHead>
              <div className="divide-y divide-[color:var(--kr-rule)]">
                {f.news.map((n) => (
                  <Link key={n.slug} href={`/news/${n.slug}`} className="group grid grid-cols-[120px_minmax(0,1fr)] sm:grid-cols-[200px_minmax(0,1fr)] gap-4 py-4">
                    <KrImg src={n.image} className="aspect-[16/10] rounded-[4px]" />
                    <div className="min-w-0">
                      <h3 className="kr-cond font-bold text-[18px] sm:text-[22px] leading-[1.2] group-hover:text-[color:var(--kr-gold-dark)] transition-colors">{n.title}</h3>
                      <div className="mt-1.5 text-[12.5px] kr-muted">{n.date}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {main}
        </div>

        {/* 4 — bočný stĺpec */}
        <aside className="min-w-0 space-y-10" aria-label="Doplňující údaje">
          {f.audience && (
            <div>
              <SectionHead>Diváci</SectionHead>
              <div className="flex items-end gap-3 mt-4">
                <span className="kr-cond font-bold text-[44px] leading-none">{f.audience.percent} %</span>
                <span className="text-[13px] kr-muted pb-1">{f.audience.count.toLocaleString('cs-CZ')} hodnocení</span>
              </div>
              <div className="mt-4 space-y-1.5">
                {f.audience.distribution.map((n, i) => (
                  <div key={i} className="grid grid-cols-[30px_minmax(0,1fr)_36px] items-center gap-2.5 text-[12.5px]">
                    <span className="kr-muted font-bold">{5 - i} ★</span>
                    <span className="h-2 rounded-full bg-[#eee] overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${Math.round((n / totalVotes) * 100)}%`, background: i < 2 ? 'var(--kr-gold)' : '#bbb' }} />
                    </span>
                    <span className="text-right kr-muted tabular-nums">{Math.round((n / totalVotes) * 100)} %</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {side}

          {extraFacts.length > 0 && (
            <div>
              <SectionHead>Údaje</SectionHead>
              <dl>
                {extraFacts.map((x) => (
                  <div key={x.label} className="flex justify-between gap-4 py-2.5 border-b kr-line text-[14px]">
                    <dt className="kr-muted">{x.label}</dt>
                    <dd className="font-bold text-right">{x.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {f.similar.length > 0 && (
            <div>
              <SectionHead>Podobné tituly</SectionHead>
              <div className="divide-y divide-[color:var(--kr-rule)]">
                {f.similar.map((s) => (
                  <Link key={s.slug} href={`/movie/${s.slug}`} className="group flex gap-3.5 py-3 items-center">
                    <KrImg src={s.poster} className="w-[50px] h-[75px] rounded-[4px] flex-none" />
                    <span className="min-w-0 flex-1">
                      <span className="kr-cond block font-bold text-[17px] leading-tight group-hover:text-[color:var(--kr-gold-dark)] transition-colors truncate">{s.title}</span>
                      <span className="block text-[12.5px] kr-muted mt-0.5">{s.year}</span>
                    </span>
                    {s.score !== null && <Score stars={s.score / 20} />}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
