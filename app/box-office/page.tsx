import Link from 'next/link';
import type { Metadata } from 'next';
import { getCachedBoxOfficeMovies } from '@/lib/cachedMovieData';
import { getWeekendBoxOffice } from '@/lib/weekendBoxOffice';
import { prisma } from '@/lib/prisma';
import { sharpImage } from '@/lib/imageQuality';
import ReturnMeter from '@/components/kf/ReturnMeter';
import { money, returnStatus, RETURN_NOTE, type ReturnStatus } from '@/lib/kfReturn';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Box Office' };

// Box Office — schválený návrh č. 4 (verejný): vodorovné pruhy podľa tržieb, plagát a poradie,
// vpravo návratnosť (× rozpočtu) so stavom a ukazovateľom. Záložky Víkend / Rok / Všech dob.
const img = (u: string | null | undefined, w: number) => (u ? sharpImage(u, w) || u : null);

type Row = { key: string; rank: number; title: string; href: string | null; poster: string | null; value: number; valueLabel: string; sub: string; ret: ReturnStatus | null };

function weekendLabel(a: string, b: string) {
  const s = new Date(a);
  const e = new Date(b);
  return s.getMonth() === e.getMonth()
    ? `${s.getDate()}.–${e.getDate()}. ${e.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' })}`
    : `${s.getDate()}. ${s.getMonth() + 1}. – ${e.getDate()}. ${e.getMonth() + 1}. ${e.getFullYear()}`;
}

export default async function BoxOfficePage(props: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await props.searchParams;
  const year = new Date().getFullYear();
  const tab = sp.tab === 'rok' || sp.tab === 'vse' ? sp.tab : 'vikend';
  let rows: Row[] = [];
  let label = '';

  if (tab === 'vikend') {
    const weekend = await getWeekendBoxOffice().catch(() => null);
    const entries = weekend?.entries || [];
    const ids = entries.map((e) => e.movie?.id).filter(Boolean) as string[];
    const fin = ids.length ? await prisma.movie.findMany({ where: { id: { in: ids } }, select: { id: true, budget: true, boxOffice: true } }).catch(() => []) : [];
    const finOf = new Map(fin.map((m) => [m.id, m]));
    label = weekend?.weekendStart && weekend?.weekendEnd ? `Víkend ${weekendLabel(weekend.weekendStart, weekend.weekendEnd)} · tržby v USA` : 'Poslední víkend · tržby v USA';
    rows = entries.map((e) => {
      const f = e.movie ? finOf.get(e.movie.id) : null;
      const ww = f?.boxOffice ? Number(f.boxOffice) : null;
      return {
        key: `${e.rank}-${e.title}`,
        rank: e.rank,
        title: e.title,
        href: e.movie ? `/movie/${e.movie.slug}` : null,
        poster: img(e.poster, 200),
        value: e.grossValue || 0,
        valueLabel: money(e.grossValue),
        sub: [e.weeks === 1 ? 'Nová premiéra' : e.weeks ? `${e.weeks}. týden` : null, e.totalLabel ? `celkem USA ${e.totalLabel}` : null, ww ? `svět ${money(ww)}` : null].filter(Boolean).join(' · '),
        ret: returnStatus(ww, f?.budget ? Number(f.budget) : null, e.weeks === 1)
      };
    });
  } else {
    const all = await getCachedBoxOfficeMovies().catch(() => [] as any[]);
    const list = all
      .filter((m: any) => m.boxOffice && Number(m.boxOffice) > 0 && (tab === 'vse' || String(m.year || '').startsWith(String(year))))
      .sort((a: any, b: any) => Number(b.boxOffice) - Number(a.boxOffice))
      .slice(0, 30);
    label = tab === 'rok' ? `Nejvýdělečnější filmy roku ${year} · celosvětové tržby` : 'Nejvýdělečnější filmy všech dob v naší databázi · celosvětové tržby';
    rows = list.map((m: any, i: number) => ({
      key: m.id,
      rank: i + 1,
      title: m.title,
      href: `/movie/${m.slug}`,
      poster: img(m.poster, 200),
      value: Number(m.boxOffice),
      valueLabel: money(Number(m.boxOffice)),
      sub: [m.year, m.budget ? `rozpočet ${money(Number(m.budget))}` : null].filter(Boolean).join(' · '),
      ret: returnStatus(Number(m.boxOffice), m.budget ? Number(m.budget) : null)
    }));
  }
  const max = Math.max(1, ...rows.map((r) => r.value));

  return (
    <div className="kf kf-bo">
      <div className="kf-w">
        <div className="kf-ph"><h1>Box Office</h1><p>{label}</p></div>
        <div className="kf-bo-bar">
          <nav className="kf-pills" aria-label="Přehled">
            <Link href="/box-office" aria-current={tab === 'vikend' ? 'page' : undefined}>Víkend</Link>
            <Link href="/box-office?tab=rok" aria-current={tab === 'rok' ? 'page' : undefined}>Rok {year}</Link>
            <Link href="/box-office?tab=vse" aria-current={tab === 'vse' ? 'page' : undefined}>Všech dob</Link>
          </nav>
          <Link href="/box-office/porovnanie" className="kf-btn g">Porovnat filmy</Link>
        </div>

        {rows.length === 0 ? (
          <p className="kf-empty">Data o tržbách zatím nejsou k dispozici.</p>
        ) : (
          <ol className="kf-bo-list">
            {rows.map((r, i) => {
              const inner = (
                <>
                  <span className="n">{r.rank}</span>
                  {r.poster ? <img src={r.poster} alt="" loading="lazy" /> : <span className="ph" />}
                  <div className="mid">
                    <b>{r.title}</b>
                    <div className="track">
                      <div className={`fill ${i === 0 ? 'top' : ''}`} style={{ width: `${Math.max(14, (r.value / max) * 100)}%` }}>
                        <span>{r.valueLabel}</span>
                      </div>
                    </div>
                    {r.sub && <small>{r.sub}</small>}
                  </div>
                  <div className="ret">{r.ret ? <ReturnMeter r={r.ret} /> : <em>Rozpočet neznámý</em>}</div>
                </>
              );
              return <li key={r.key}>{r.href ? <Link href={r.href}>{inner}</Link> : <div>{inner}</div>}</li>;
            })}
          </ol>
        )}
        <p className="kf-bo-note">{RETURN_NOTE}</p>
      </div>
    </div>
  );
}
