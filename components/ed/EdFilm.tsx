import Link from 'next/link';
import type React from 'react';
import { ED_WRAP, EdImg, Kicker, Stars, Byline } from './ui';

// ---------------------------------------------------------------------------
// Profil filmu / seriálu = recenzia v štýle filmového magazínu:
// titulok, perex, autor · veľká fotka · rámček VERDIKT · text recenzie
// · bočný panel „O filmu“ · herci · galéria · diváci a diskusia.
// ---------------------------------------------------------------------------

export type EdFilmData = {
  title: string;
  originalTitle: string | null;
  kind: string;
  year: string | null;
  genres: string[];
  poster: string | null;
  image: string | null;
  imageCaption: string | null;
  synopsis: string | null;
  credits: { label: string; value: string }[];
  cast: { name: string; photo: string | null; href?: string | null }[];
  gallery: string[];
  trailerHref: string | null;
  review: { author: string; avatar: string | null; date: string; score10: number; verdict: string; body: string[] } | null;
  audience: { percent: number | null; count: number };
  related: { href: string; kicker: string; title: string; image: string | null }[];
};

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t-[3px] border-[color:var(--ed-ink)] pt-4">
      <h2 className="ed-sans text-[12.5px] font-bold uppercase tracking-[.12em]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function EdFilm({ f, actions, community, side }: { f: EdFilmData; actions?: React.ReactNode; community?: React.ReactNode; side?: React.ReactNode }) {
  const r = f.review;
  const kindLabel = f.kind === 'Seriál' ? 'seriálu' : 'filmu';

  return (
    <article className="ed bg-white text-[color:var(--ed-ink)]">
      <header className={`${ED_WRAP} pt-10 sm:pt-14 text-center max-w-[980px]`}>
        <Kicker>{r ? `Recenze ${kindLabel}` : f.kind}</Kicker>
        <h1 className="ed-display text-[44px] sm:text-[68px] leading-[1.02] mt-3">
          {f.title}
          {r && <span className="text-[color:var(--ed-muted)]"> — recenze</span>}
        </h1>
        {r ? (
          <p className="ed-serif text-[19px] sm:text-[23px] leading-[1.4] text-[color:var(--ed-text)] mt-4 max-w-[780px] mx-auto">{r.verdict}</p>
        ) : (
          f.synopsis && <p className="ed-serif text-[19px] sm:text-[22px] leading-[1.45] text-[color:var(--ed-text)] mt-4 max-w-[780px] mx-auto line-clamp-3">{f.synopsis}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          {r && <Byline author={r.author} date={r.date} />}
          <span className="ed-sans text-[11.5px] font-bold uppercase tracking-[.08em] text-[color:var(--ed-muted)]">
            {[f.originalTitle !== f.title ? f.originalTitle : null, f.year, f.genres.slice(0, 3).join(', ')].filter(Boolean).join(' · ')}
          </span>
        </div>
      </header>

      <figure className={`${ED_WRAP} mt-8 sm:mt-10`}>
        <EdImg src={f.image || f.poster} alt={f.title} className="aspect-[16/9] sm:aspect-[21/9]" eager />
        {f.imageCaption && <figcaption className="ed-sans text-[12px] text-[color:var(--ed-muted)] mt-2 text-right">{f.imageCaption}</figcaption>}
      </figure>

      <div className={`${ED_WRAP} mt-10 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-12`}>
        <div className="min-w-0 max-w-[720px] w-full mx-auto lg:mx-0 lg:ml-auto">
          {actions && <div className="flex flex-wrap gap-2.5 mb-8">{actions}</div>}

          {r && (
            <div className="border-y-[3px] border-[color:var(--ed-ink)] py-6 grid sm:grid-cols-[auto_minmax(0,1fr)] gap-6 items-center">
              <div className="text-center sm:pr-6 sm:border-r border-dotted border-[#999]">
                <div className="ed-display text-[64px] leading-none">
                  {r.score10}
                  <span className="text-[26px] text-[color:var(--ed-muted)]">/10</span>
                </div>
                <Stars score10={r.score10} size={20} className="mt-2" />
              </div>
              <div>
                <div className="ed-sans text-[12px] font-bold uppercase tracking-[.14em] text-[color:var(--ed-red)]">Verdikt</div>
                <p className="ed-serif text-[20px] leading-[1.4] mt-1.5">{r.verdict}</p>
                <div className="ed-sans text-[13px] text-[color:var(--ed-muted)] mt-3">
                  Diváci: <b className="text-[color:var(--ed-ink)]">{f.audience.percent === null ? '–' : `${f.audience.percent} %`}</b> z {f.audience.count.toLocaleString('cs-CZ')} hodnocení
                </div>
              </div>
            </div>
          )}

          {r && (
            <div className="ed-serif ed-article text-[19px] sm:text-[20px] leading-[1.7] text-[#222] mt-9 space-y-6">
              {r.body.map((p, i) => (
                <p key={i} className={i === 0 && p.length > 220 ? 'ed-dropcap' : ''}>
                  {p}
                </p>
              ))}
              <div className="flex items-center gap-3 pt-4">
                {r.avatar ? <EdImg src={r.avatar} className="w-12 h-12 rounded-full flex-none" /> : null}
                <div className="ed-sans text-[13px] leading-snug">
                  <div className="font-bold uppercase tracking-[.06em]">{r.author}</div>
                  <div className="text-[color:var(--ed-muted)]">Filmový kritik KrálFilmu.cz</div>
                </div>
              </div>
            </div>
          )}

          {f.synopsis && r && (
            <section className="mt-14">
              <h2 className="ed-display text-[30px]">O {kindLabel}</h2>
              <p className="ed-serif text-[18.5px] leading-[1.65] text-[#333] mt-3">{f.synopsis}</p>
            </section>
          )}

          {f.cast.length > 0 && (
            <section className="mt-12">
              <h2 className="ed-display text-[30px]">Hrají</h2>
              <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                {f.cast.slice(0, 9).map((p) => (
                  <li key={p.name}>
                    <Link href={p.href || '#'} className="group flex items-center gap-3">
                      {p.photo ? (
                        <EdImg src={p.photo} className="w-12 h-12 rounded-full flex-none" />
                      ) : (
                        <span className="w-12 h-12 rounded-full flex-none bg-[color:var(--ed-tint)] border border-[color:var(--ed-rule)] inline-flex items-center justify-center ed-display text-[16px] text-[color:var(--ed-muted)]">
                          {p.name
                            .split(' ')
                            .map((w) => w[0])
                            .slice(0, 2)
                            .join('')}
                        </span>
                      )}
                      <span className="ed-serif text-[16.5px] leading-tight group-hover:text-[color:var(--ed-red)]">{p.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {f.gallery.length > 0 && (
            <section className="mt-12">
              <h2 className="ed-display text-[30px]">Galerie</h2>
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {f.gallery.slice(0, f.gallery.length >= 6 ? 6 : f.gallery.length >= 3 ? 3 : f.gallery.length).map((g) => (
                  <EdImg key={g} src={g} className="aspect-[3/2]" />
                ))}
              </div>
            </section>
          )}

          {community && <div className="mt-14">{community}</div>}
        </div>

        <aside className="min-w-0 space-y-10">
          <Box title={`O ${kindLabel}`}>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4">
              <EdImg src={f.poster} alt={f.title} className="aspect-[2/3]" />
              <div className="min-w-0">
                <div className="ed-display text-[22px] leading-tight">{f.title}</div>
                {f.originalTitle && f.originalTitle !== f.title && <div className="ed-serif italic text-[15px] text-[color:var(--ed-muted)] mt-0.5">{f.originalTitle}</div>}
                <div className="ed-sans text-[13px] text-[color:var(--ed-muted)] mt-1.5">{f.genres.join(', ')}</div>
                {f.trailerHref && (
                  <a href={f.trailerHref} className="mt-3 inline-flex items-center gap-2 h-9 px-3.5 bg-[color:var(--ed-red)] text-white ed-sans text-[12px] font-bold uppercase tracking-[.08em] hover:bg-[#9e0d23]">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
                    </svg>
                    Trailer
                  </a>
                )}
              </div>
            </div>
            <dl className="mt-5 ed-sans text-[14px]">
              {f.credits.map((c) => (
                <div key={c.label} className="py-2.5 border-b border-dotted border-[#999] grid grid-cols-[100px_minmax(0,1fr)] gap-3">
                  <dt className="font-bold uppercase text-[11.5px] tracking-[.08em] pt-0.5">{c.label}</dt>
                  <dd className="text-[#333]">{c.value}</dd>
                </div>
              ))}
            </dl>
          </Box>

          {side}

          {f.related.length > 0 && (
            <Box title="Související zprávy">
              <ul className="space-y-5">
                {f.related.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="group grid grid-cols-[96px_minmax(0,1fr)] gap-3.5">
                      <EdImg src={n.image} className="aspect-[3/2]" />
                      <span>
                        <Kicker>{n.kicker}</Kicker>
                        <span className="block ed-serif text-[15.5px] leading-snug mt-0.5 group-hover:text-[color:var(--ed-red)]">{n.title}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Box>
          )}
        </aside>
      </div>
    </article>
  );
}
