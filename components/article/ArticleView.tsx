import DataBody from '../data/DataBody';
import ReadBeacon from './ReadBeacon';
import ReadingTools from './ReadingTools';
import styles from './Reading.module.css';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getDictionary, getUserLanguage } from '@/lib/i18n';
import Logo from '../Logo';
import TrailerButton from './TrailerButton';
import ShareIcons from '../kf/ShareIcons';
import { ArticleActionsProvider, MobileActionBar, ReadingProgressBar } from './ArticleActions';
import { ApArrow, ApClock, ApThumb, ApUser } from './ArticleIcons';

// ---------------------------------------------------------------------------
// Nové zobrazenie článku (novinky aj blog). Rovnaký vzhľad pre prihlásených
// aj pre zdieľanú verziu (/sdilet/…) — tá má readOnly: žiadne odkazy, žiadne
// tlačidlá, nikam sa z nej nedá preklikať, len čítať.
// ---------------------------------------------------------------------------

export type ArticleCard = { key: string; title: string; href: string | null; image: string | null; label: string; minutes?: number };

export type ArticleMovieData = {
  title: string;
  href: string | null;
  poster: string | null;
  year: string | null;
  genres: string[];
  runtimeMinutes: number | null;
  isSeries: boolean;
  percent: number | null;
  ratingCount: number;
  facts: { label: string; value: string }[];
  cast: { name: string; href: string | null; photo: string | null }[];
  movieId: string | null;
  inWatchlist: boolean | null; // null = tlačidlo „Chci vidět“ sa nezobrazí
};

export type ReadOnlyCommentData = {
  id: string;
  body: string;
  createdAt: string;
  name: string;
  avatar: string | null;
  isAuthor: boolean;
  likeCount: number;
  replies: ReadOnlyCommentData[];
};

export type ArticleViewProps = { en?:boolean;
  readOnly: boolean;
  kicker: string;
  breadcrumb: { label: string; href: string | null }[];
  chips: string[];
  title: string;
  perex: string | null;
  minutes: number;
  date: string;
  author: {
    name: string;
    avatar: string | null;
    href: string | null;
    isCritic: boolean;
    stats: string | null;
    bio: string | null;
    follow: { targetId: string; initialFollowing: boolean } | null;
  };
  cover: string | null;
  coverSrcSet?:string;
  coverSource?:string;
  trailerYoutubeId: string | null;
  html: string;
  movie: ArticleMovieData | null;
  tags: { label: string; href: string | null }[];
  likes: { myValue: number; likeCount: number; dislikeCount: number } | null;
  canReact: boolean;
  likeTarget: { newsId?: string } | null;
  commentCount: number | null;
  comments?: ReactNode;
  readOnlyComments?: ReadOnlyCommentData[];
  mostRead: ArticleCard[];
  mostReadTitle: string;
  related: ArticleCard[];
  sharePath: string | null;
  notice?: ReactNode;
  adminBar?: ReactNode;
  readTarget?: {type:'blog'|'news';id:string};
  footer?: ReactNode;
};

// Odkaz len mimo zdieľanej verzie — inak obyčajný <div>/<span>.
function Maybe({ href, readOnly, className, children }: { href: string | null; readOnly: boolean; className?: string; children: ReactNode }) {
  if (href && !readOnly) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return <div className={className}>{children}</div>;
}

function Avatar({ src, name, className }: { src: string | null; name: string; className: string }) {
  if (src) return <img src={src} alt={name} className={`${className} object-cover`} />;
  return (
    <span className={`${className} flex items-center justify-center bg-surface2 text-muted`}>
      <ApUser className="w-1/2 h-1/2" />
    </span>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

function formatRuntime(min: number | null) {
  if (!min || min <= 0) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
}

function scoreStroke(p: number) {
  if (p >= 70) return '#3DD68C';
  if (p >= 20) return '#4C8DFF';
  return '#9CA3AF';
}

function ScoreRing({ percent, size = 76 }: { percent: number; size?: number }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${percent} %`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={scoreStroke(percent)}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (c * percent) / 100}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dy="0.35em" textAnchor="middle" fill="#fff" fontWeight="800" fontSize={size * 0.24} style={{ fontFamily: 'var(--font-display)' }}>
        {percent}%
      </text>
    </svg>
  );
}

function ReadOnlyComment({ c, authorLabel, depth = 0 }: { c: ReadOnlyCommentData; authorLabel: string; depth?: number }) {
  const date = new Date(c.createdAt).toLocaleDateString('cs-CZ');
  return (
    <div className={`flex gap-3 ${depth ? 'mt-3' : 'mb-5'}`}>
      <Avatar src={c.avatar} name={c.name} className={`${depth ? 'w-8 h-8' : 'w-10 h-10'} rounded-full flex-none`} />
      <div className="flex-1 min-w-0">
        <div className={`ap-bubble ${c.isAuthor ? 'is-author' : ''}`}>
          <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
            <span className="truncate">{c.name}</span>
            {c.isAuthor && <span className="ap-badge ap-badge-author">{authorLabel}</span>}
            <span className="ml-auto text-[12.5px] font-normal text-muted flex-none">{date}</span>
          </div>
          <p className="text-[15px] leading-[1.55] text-ink mt-1 whitespace-pre-wrap break-words">{c.body}</p>
        </div>
        {c.likeCount > 0 && (
          <div className="flex items-center gap-1.5 mt-1.5 ml-1.5 text-[12.5px] font-semibold text-muted">
            <ApThumb className="w-[15px] h-[15px]" />
            {c.likeCount}
          </div>
        )}
        {c.replies.map((r) => (
          <ReadOnlyComment key={r.id} c={r} authorLabel={authorLabel} depth={depth + 1} />
        ))}
      </div>
    </div>
  );
}

// Statická hlavička zdieľanej verzie: logo a názvy sekcií — nič z toho nie je odkaz.
function StaticHeader({ t }: { t: (k: string, f: string) => string }) {
  const items: [string, string][] = [
    ['nav.novinky', 'Novinky'],
    ['nav.kino', 'Kino'],
    ['nav.vod', 'VOD'],
    ['nav.filmy', 'Filmy'],
    ['nav.serialy', 'Seriály'],
    ['nav.rebricky', 'Žebříčky'],
    ['nav.zanre', 'Žánry'],
    ['nav.box_office', 'Box Office'],
    ['nav.pouzivatelia', 'Uživatelé'],
    ['nav.diskusie', 'Diskuze']
  ];
  return (
    <header className="bg-card border-b border-line select-none" aria-hidden="true">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="h-[60px] flex items-center">
          <Logo className="h-8 w-auto" />
        </div>
        <div className="flex gap-6 h-11 items-center overflow-hidden whitespace-nowrap text-[14px] font-semibold text-muted">
          {items.map(([k, f], i) => (
            <span key={k} className={i === 0 ? 'text-ink ap-nav-on' : ''}>
              {t(k, f)}
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}

export default async function ArticleView(p: ArticleViewProps) {
  const dict = await getDictionary(p.en?'en':await getUserLanguage());
  const t = (k: string, f: string) => dict[k] || f;
  const ro = p.readOnly;

  // Text článku: okrem citácií a obrázkov s popiskom nič iné medzi textom (schválený návrh č. 3).
  const html = withCaptions(p.html);
  const dateTime = new Date(p.date).toLocaleString(p.en?'en-GB':'cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague' });
  const hasComments = p.commentCount !== null;
  const lead = p.related[0];


  const content = (
    <ArticleActionsProvider
      readOnly={ro}
      likes={p.likes}
      canReact={p.canReact}
      likeTarget={p.likeTarget}
      commentCount={p.commentCount}
      sharePath={p.sharePath}
      title={p.title}
    >
      <ReadingProgressBar />
      <article className={`kf kf-art kf-art4 ${styles.page}`}>
        {/* ---------- Pruh s drobčekovou navigáciou (návrh č. 4) ---------- */}
        <div className="kf-art4-bar">
          <div className="kf-w">
            <nav className="kf-art4-crumbs" aria-label="breadcrumb">
              {p.breadcrumb.map((b, i) => (
                <span key={i}>
                  {i > 0 && <i aria-hidden="true">/</i>}
                  {b.href && !ro ? <Link href={b.href}>{b.label}</Link> : <span>{b.label}</span>}
                </span>
              ))}
            </nav>
          </div>
        </div>

        <header className={`kf-w ${styles.intro}`}>
          {p.notice}
          {p.adminBar}
          <div className={p.cover ? styles.cover : styles.plain}>
            {p.readTarget && <ReadBeacon key={p.readTarget.id} {...p.readTarget} />}
            {p.cover && <img fetchPriority="high" src={p.cover} srcSet={p.coverSrcSet} sizes={p.coverSrcSet?'(max-width: 1200px) 100vw, 1180px':undefined} alt="" />}
            <h1 className="kf-art4-h"><span className="sr-only">{p.kicker} · </span>{p.title}</h1>
          </div>
            <div className="kf-art4-meta">
              <Maybe href={p.author.href} readOnly={ro} className="kf-art4-author">
                <Avatar src={p.author.avatar} name={p.author.name} className="w-10 h-10 rounded-full" />
                <b>{p.author.name}</b>
                {p.author.isCritic && <em>{p.en?'Editorial team':'Redakce'}</em>}
              </Maybe>
              <span className="kf-art4-date"><time dateTime={p.date}>{dateTime}</time> · {p.minutes} {p.en?'min read':t('clanok.min_cteni', 'min čtení')}</span>
              {!ro && !p.movie && p.trailerYoutubeId && <TrailerButton youtubeId={p.trailerYoutubeId} title={p.title} />}
              {!ro && <ShareIcons title={p.title} />}
            </div>
        </header>
        <div className={`kf-w ${styles.layout}`}>
          <div className={styles.main}>
            {!ro && <ReadingTools en={p.en} key={p.sharePath || p.title} comments={p.commentCount} />}
            {p.perex && <p className="kf-art4-perex">{p.perex}</p>}
            <DataBody en={p.en} id="ap-text" className={`kf-art-body kf-art4-body ${styles.copy}`} html={html} />

            {p.readTarget?.type==='news'&&!ro&&<footer className="story-credit">
              {p.movie?.cast.some(c=>c.href)&&<p><b>{p.en?'Cast':'Obsazení'} · </b>{p.movie.cast.filter(c=>c.href).slice(0,5).map(c=><Link key={c.href} href={c.href!}>{c.name}</Link>)}</p>}
              {p.coverSource&&<small>{p.en?'Cover image':'Titulní fotografie'} · {p.coverSource}</small>}
              {p.author.bio&&<p><b>{p.author.name}</b> {p.author.bio.slice(0,320)}</p>}
              {!p.en&&<Link href="/redakce">Redakce a zdroje</Link>}
              <Link href={p.en?'/en/contact#contact':'/provozovatel#kontakt'}>{p.en?'Report an error':'Nahlásit chybu'}</Link>
            </footer>}
            {p.tags.length > 0 && (
              <div className="kf-art-tags">
                {p.tags.map((tag, ti) =>
                  tag.href && !ro ? (
                    <Link key={`${ti}-${tag.label}`} href={tag.href}>{tag.label}</Link>
                  ) : (
                    <span key={`${ti}-${tag.label}`}>{tag.label}</span>
                  )
                )}
              </div>
            )}

          </div>

          <aside className={styles.rail}>
            {p.movie && (
              <div className={`kf-art4-box ${styles.film}`}>
                <h4>{p.en?'Featured title':'Právě čtete o'}</h4>
                <Maybe href={p.movie.href} readOnly={ro} className="kf-art4-movie">
                  {p.movie.poster ? <img src={p.movie.poster} alt="" /> : <span className="ph" />}
                  <span>
                    <b>{p.movie.title}</b>
                    <small>{[p.en?(p.movie.isSeries?'TV show':'Movie'):p.movie.isSeries ? 'Seriál' : 'Film', p.movie.year, p.movie.genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</small>
                    {p.movie.percent !== null && <em>{p.movie.percent} %<i> · {p.movie.ratingCount} {p.en?'ratings':'hodnocení'}</i></em>}
                  </span>
                </Maybe>
                {!ro && p.trailerYoutubeId && <TrailerButton youtubeId={p.trailerYoutubeId} title={p.movie.title} />}
              </div>
            )}
            {p.mostRead.length > 0 && (
              <div className="kf-art4-box">
                <h4>{p.mostReadTitle}</h4>
                {p.mostRead.slice(0, 5).map((r, i) => (
                  <Maybe key={r.key} href={r.href} readOnly={ro} className="kf-art4-mr">
                    <em>0{i + 1}</em>
                    <b>{r.title}</b>
                  </Maybe>
                ))}
              </div>
            )}
            {!ro && <div id="section-nav" className={styles.contents} />}
          </aside>
        </div>

        {lead && (
          <section className={`kf-w ${styles.related}`}>
            <h2>{p.en?'More stories':t('clanok.mohlo_by_vas_zajimat', 'Mohlo by vás zajímat')}</h2>
            <div>
              {p.related.slice(0, 4).map(r => (
                <Maybe key={r.key} href={r.href} readOnly={ro} className={styles.recommendation}>
                  {r.image && <img src={r.image} alt="" loading="lazy" />}
                  <small>{r.label}</small>
                  <b>{r.title}</b>
                </Maybe>
              ))}
            </div>
            {!ro && <Link href={p.en?'/en/news':'/novinky'}>{p.en?'All news →':'Všechny novinky →'}</Link>}
          </section>
        )}
        {hasComments && <div className={`kf-w ${styles.discussion}`}>
            {hasComments && !ro && <div className="kf-art-disc">{p.comments}</div>}
            {hasComments && ro && (
              <section id="diskuze" className="kf-art-disc">
                <h2 className="kf-dh">{t('clanok.diskuze', 'Diskuze')} <span>{p.commentCount}</span></h2>
                {(p.readOnlyComments || []).length === 0 ? (
                  <p className="kf-dempty">{t('clanok.zatim_bez_komentaru', 'Zatím žádné komentáře.')}</p>
                ) : (
                  (p.readOnlyComments || []).map((c) => <ReadOnlyComment key={c.id} c={c} authorLabel={t('clanok.badge_autor', 'AUTOR')} />)
                )}
              </section>
            )}
        </div>}
        {p.footer}
      </article>
      <MobileActionBar />
    </ArticleActionsProvider>
  );

  if (!ro) return content;

  return (
    <main className={`min-h-screen bg-white ap-readonly`}>
      <StaticHeader t={t} />
      {content}
    </main>
  );
}

// Obrázok v texte dostane popisok z alt/title (ak ho má) — <figure><figcaption>.
function withCaptions(html: string) {
  return html.replace(/<p>\s*(<img[^>]*>)\s*<\/p>/g, (_m, img: string) => {
    const cap = (img.match(/\b(?:title|alt)="([^"]{3,})"/) || [])[1];
    return `<figure>${img}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  });
}
