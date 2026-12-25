import Link from 'next/link';

// Reklamná plocha po stranách webu (ako na ČSFD) — 160×600 „skyscraper“.
// Kým nie je pripojená reklamná sieť, ukazuje sa decentná rezervovaná plocha
// s odkazom pre inzerentov. Kód reklamy (napr. Google AdSense / Sklik) sa
// neskôr vloží sem — jedno miesto pre celý web.
export default function AdRail({ side }: { side: 'l' | 'r' }) {
  return (
    <aside className={`kf-rail ${side}`} aria-label="Reklama">
      <div className="kf-rail-in">
        <span className="kf-ad-lbl">Reklama</span>
        <div className="kf-ad kf-ad-sky" data-ad-slot={side === 'l' ? 'sky-left' : 'sky-right'}>
          <Link href="/napis-nam">
            <b>Zde může být vaše reklama</b>
            <small>160 × 600</small>
          </Link>
        </div>
      </div>
    </aside>
  );
}
