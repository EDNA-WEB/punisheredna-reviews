import Link from 'next/link';
import type React from 'react';
import ReturnMeter from './ReturnMeter';
import { fmtX, type ReturnStatus } from '@/lib/kfReturn';

// ---------------------------------------------------------------------------
// Profil filmu / seriálu — schválená hlavička č. 2 (tmavý rozmazaný pás, plagát,
// fakty, hodnotenie a návratnosť) a telo č. 5 (herci 01–09, filmový pás galérie,
// diskusia; bočný panel „Jak se vám líbil?“, „Tvůrci a čísla“, „Novinky o filmu“).
// ---------------------------------------------------------------------------

export type KfFilmData = {
  title: string;
  originalTitle: string | null;
  kind: string;
  year: string | null;
  runtime: string | null;
  genres: string[];
  poster: string | null;
  backdrop: string | null;
  synopsis: string | null;
  facts: { label: string; value: string }[];
  credits: { label: string; value: string }[];
  percent: number | null;
  ratingCount: number;
  ret: ReturnStatus | null;
  retLine: string | null;
  cast: { name: string; photo: string | null; href: string | null; meta: string | null }[];
  gallery: string[];
  news: { href: string; title: string; image: string | null; date: string }[];
  seasons: { href: string; label: string; meta: string }[];
};

function Ring({ p }: { p: number }) {
  return (
    <span className="kf-ring" style={{ width: 92, height: 92, background: `conic-gradient(#ceff38 ${p * 3.6}deg,#ffffff26 0)` }}>
      <i style={{ fontSize: 24 }}>{p}<small>%</small></i>
    </span>
  );
}

export default function KfFilm({ f, actions, rate, discussion, admin,en=false }: { en?:boolean; f: KfFilmData; actions?: React.ReactNode; rate: React.ReactNode; discussion: React.ReactNode; admin?: React.ReactNode }) {
  const meta = [f.originalTitle && f.originalTitle !== f.title ? f.originalTitle : null, f.year, f.runtime].filter(Boolean).join(' · ');
  return (
    <div className="kf kf-film">
      <header className="kf-fh">
        {(f.backdrop || f.poster) && <div className="kf-fh-bg" style={{ backgroundImage: `url(${f.backdrop || f.poster})` }} />}
        <div className="kf-w kf-fh-in">
          <div className="kf-fh-poster">{f.poster ? <img src={f.poster} alt={f.title} /> : <span />}</div>
          <div className="kf-fh-main">
            <span className="kf-tag">{f.kind}</span>
            <h1>{f.title}</h1>
            {meta && <div className="kf-fh-meta">{meta}</div>}
            {f.genres.length > 0 && (
              <div className="kf-fh-genres">{f.genres.slice(0, 4).map((g) => <span key={g}>{g}</span>)}</div>
            )}
            {f.synopsis && <p className="kf-fh-syn">{f.synopsis}</p>}
            {f.facts.length > 0 && (
              <dl className="kf-fh-facts">
                {f.facts.map((x) => (
                  <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>
                ))}
              </dl>
            )}
            {actions && <div className="kf-fh-actions">{actions}</div>}
          </div>
          <aside className="kf-fh-side">
            <div className="kf-fh-score">
              {f.percent !== null ? <Ring p={f.percent} /> : <span className="kf-fh-noscore">–</span>}
              <div>
                <b>{en?'Reader rating':'Hodnocení čtenářů'}</b>
                <small>{en?f.ratingCount.toLocaleString('en-GB')+' votes':f.ratingCount ? `${f.ratingCount} ${f.ratingCount === 1 ? 'hlas' : f.ratingCount < 5 ? 'hlasy' : 'hlasů'}` : 'Zatím bez hodnocení'}</small>
              </div>
            </div>
            {f.ret && (
              <div className="kf-fh-ret">
                <small>{en?'Return':'Návratnost'}</small>
                <div className="kf-fh-ret-x">{en?fmtX(f.ret.x).replace(',','.'):fmtX(f.ret.x)}<span>{en?['','Below budget','Budget covered','Profitable','Blockbuster'][f.ret.seg]:f.ret.label}</span></div>
                <ReturnMeter en={en} r={f.ret} compact />
                {f.retLine && <em>{f.retLine}</em>}
              </div>
            )}
          </aside>
        </div>
      </header>

      <div className="kf-w kf-fb">
        <div className="kf-fb-main">
          {f.seasons.length > 0 && (
            <section className="kf-fb-sec">
              <div className="kf-sh"><h2>{en?'Seasons and episodes':'Série a epizody'}</h2></div>
              <div className="kf-chips">
                {f.seasons.map((s) => <Link key={s.href} href={s.href}>{s.label} <span style={{ opacity: 0.6, fontWeight: 600 }}>{s.meta}</span></Link>)}
              </div>
            </section>
          )}

          {f.cast.length > 0 && (
            <section className="kf-fb-sec">
              <div className="kf-sh"><h2>{en?'Cast':'Hrají'}</h2></div>
              <ol className="kf-cast">
                {f.cast.slice(0, 9).map((c, i) => {
                  const inner = (
                    <>
                      <span className="n">{String(i + 1).padStart(2, '0')}</span>
                      {c.photo ? <img src={c.photo} alt="" loading="lazy" /> : <span className="ph">{c.name.slice(0, 1)}</span>}
                      <span className="t"><b>{c.name}</b>{c.meta && <small>{c.meta}</small>}</span>
                    </>
                  );
                  return <li key={c.name}>{c.href ? <Link href={c.href}>{inner}</Link> : <div>{inner}</div>}</li>;
                })}
              </ol>
            </section>
          )}

          {f.gallery.length > 0 && (
            <section className="kf-fb-sec">
              <div className="kf-sh"><h2>{en?'Gallery':'Galerie'}</h2></div>
              <div className="kf-strip">
                {f.gallery.map((g) => <img key={g} src={g} alt="" loading="lazy" />)}
              </div>
            </section>
          )}

          {(!en||discussion)&&<section className="kf-fb-sec" id="diskuze">
            <div className="kf-sh"><h2>{en?'Discussion':'Diskuze'}</h2></div>
            {discussion}
          </section>}
        </div>

        <aside className="kf-fb-side">
          {(!en||rate)&&<div className="kf-rate-box">
            <h3>{en?'How would you rate it?':'Jak se vám líbil?'}</h3>
            {rate}
          </div>}
          {f.credits.length > 0 && (
            <div className="kf-side-box">
              <h4>{en?'Credits & details':'Tvůrci a čísla'}</h4>
              <dl>
                {f.credits.map((c) => (
                  <div key={c.label}><dt>{c.label}</dt><dd>{c.value}</dd></div>
                ))}
              </dl>
            </div>
          )}
          {f.news.length > 0 && (
            <div className="kf-side-box">
              <h4>{en?'Related news':'Novinky o '+(f.kind === 'Seriál' ? 'seriálu' : 'filmu')}</h4>
              {f.news.map((n) => (
                <Link key={n.href} href={n.href} className="kf-side-news">
                  {n.image ? <img src={n.image} alt="" loading="lazy" /> : <span className="ph" />}
                  <span><b>{n.title}</b><small>{n.date}</small></span>
                </Link>
              ))}
            </div>
          )}
          {admin}
        </aside>
      </div>
    </div>
  );
}
