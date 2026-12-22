// Drobné stavebné prvky nového dizajnu KrálFilmu (obrázok, hviezdičky, percentá).

export function KrImg({ src, className, alt = '' }: { src: string | null; className: string; alt?: string }) {
  return (
    <div className={`kr-img ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt={alt} loading="lazy" />}
    </div>
  );
}

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z';

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="kr-stars" aria-label={`${value.toLocaleString('cs-CZ')} z 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = value >= i + 1 ? 1 : value >= i + 0.5 ? 0.5 : 0;
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <path d={STAR} fill="currentColor" opacity={0.25} />
            {fill === 1 && <path d={STAR} fill="currentColor" />}
            {fill === 0.5 && (
              <g style={{ clipPath: 'inset(0 50% 0 0)' }}>
                <path d={STAR} fill="currentColor" />
              </g>
            )}
          </svg>
        );
      })}
    </span>
  );
}

export const pct = (stars: number) => Math.round((stars / 5) * 100);

// Hodnotenie kritika na škále /10 (hviezdy 0,5–5 → 1–10).
export function Score({ stars, className = '' }: { stars: number; className?: string }) {
  const v = Math.round(stars * 2 * 10) / 10;
  return (
    <span className={`kr-score ${className}`} aria-label={`Hodnocení ${v} z 10`}>
      {v.toLocaleString('cs-CZ')}
      <small>/10</small>
    </span>
  );
}
