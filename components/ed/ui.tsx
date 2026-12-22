import Link from 'next/link';
import type React from 'react';

// ---------------------------------------------------------------------------
// Redakčný dizajn KrálFilmu.cz — biely filmový magazín (štýl The Hollywood
// Reporter / IndieWire / Empire). Farby a písma: app/globals.css, predpona .ed
// ---------------------------------------------------------------------------

export const ED_WRAP = 'max-w-[1240px] mx-auto px-5 sm:px-8';

export function EdImg({ src, alt = '', className = '', eager = false }: { src: string | null | undefined; alt?: string; className?: string; eager?: boolean }) {
  return (
    <div className={`ed-img ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} />}
    </div>
  );
}

// Rubrika nad titulkom (červené kapitálky).
export function Kicker({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <span className={`ed-kicker ${className}`}>{children}</span>;
}

// Hviezdičky 0–5 (z hodnotenia 0–10), s polovicami.
export function Stars({ score10, size = 16, className = '' }: { score10: number; size?: number; className?: string }) {
  const v = score10 / 2;
  return (
    <span className={`inline-flex gap-[2px] text-[color:var(--ed-red)] ${className}`} aria-label={`${(Math.round(v * 2) / 2).toLocaleString('cs-CZ')} z 5 hvězdiček`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = v >= i + 1 ? 1 : v >= i + 0.5 ? 0.5 : 0;
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.6l2.85 6.05 6.65.78-4.92 4.55 1.3 6.57L12 17.3l-5.88 3.25 1.3-6.57L2.5 9.43l6.65-.78z" fill="currentColor" opacity={0.18} />
            {fill > 0 && (
              <path d="M12 2.6l2.85 6.05 6.65.78-4.92 4.55 1.3 6.57L12 17.3l-5.88 3.25 1.3-6.57L2.5 9.43l6.65-.78z" fill="currentColor" style={fill === 0.5 ? { clipPath: 'inset(0 50% 0 0)' } : undefined} />
            )}
          </svg>
        );
      })}
    </span>
  );
}

// Nadpis sekcie: hrubá linka hore, titul v strede, podtitul.
export function SectionHead({ title, sub, href, linkLabel = 'Zobrazit vše' }: { title: string; sub?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="border-t-[3px] border-[color:var(--ed-ink)] pt-5 mb-7 text-center relative">
      <h2 className="ed-display text-[30px] sm:text-[36px] leading-tight">{title}</h2>
      {sub && <p className="ed-sans text-[14.5px] text-[color:var(--ed-muted)] mt-1">{sub}</p>}
      {href && (
        <Link href={href} className="ed-sans hidden sm:inline-flex absolute right-0 top-7 items-center gap-1 text-[12.5px] font-bold uppercase tracking-[.08em] hover:text-[color:var(--ed-red)]">
          {linkLabel} ›
        </Link>
      )}
    </div>
  );
}

export function Byline({ author, date, className = '' }: { author?: string | null; date?: string | null; className?: string }) {
  return (
    <div className={`ed-sans text-[11.5px] font-bold uppercase tracking-[.08em] text-[color:var(--ed-muted)] ${className}`}>
      {author && (
        <>
          Text: <span className="text-[color:var(--ed-ink)]">{author}</span>
        </>
      )}
      {author && date && <span className="mx-2 font-normal">·</span>}
      {date}
    </div>
  );
}
