import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { sharpImage } from '@/lib/imageQuality';
import { valueLabel } from '@/lib/valueLabels';

// Databáza filmov / seriálov — schválený návrh č. 3 (tmavý, filtre vľavo: Stav / Žánr / Rok, mriežka plagátov).
const GENRES = ['Akčný', 'Dobrodružný', 'Animovaný', 'Komédia', 'Krimi', 'Dráma', 'Fantasy', 'Horor', 'Mysteriózny', 'Romantický', 'Sci-Fi', 'Thriller', 'Vojnový', 'Dokumentárny', 'Rodinný'];
const STATES = [
  { key: '', label: 'Vše' },
  { key: 'v-kinech', label: 'V kinech' },
  { key: 'pripravujeme', label: 'Připravujeme' },
  { key: 'novinky', label: 'Nové (posledních 12 měsíců)' }
];
const STEP = 30;
const img = (u: string | null, w: number) => (u ? sharpImage(u, w) || u : null);

type SP = { stav?: string; zanr?: string; rok?: string; n?: string };

export default async function Catalogue({ kind, base, sp }: { kind: 'Film' | 'Seriál'; base: string; sp: SP }) {
  const isSeries = kind === 'Seriál';
  const now = new Date();
  const stav = STATES.some((s) => s.key === sp.stav) ? sp.stav || '' : '';
  const zanr = GENRES.includes(sp.zanr || '') ? sp.zanr! : '';
  const rok = /^\d{4}$/.test(sp.rok || '') ? sp.rok! : '';
  const take = Math.min(300, Math.max(STEP, Number(sp.n) || STEP));

  const where: any = { approved: true, contentType: isSeries ? 'Seriál' : { not: 'Seriál' } };
  if (zanr) where.genres = { contains: zanr };
  if (rok) where.year = { startsWith: rok };
  if (stav === 'v-kinech') where.releaseDate = { lte: now, gte: new Date(now.getTime() - 60 * 86400000) };
  if (stav === 'pripravujeme') where.releaseDate = { gt: now };
  if (stav === 'novinky') where.releaseDate = { lte: now, gte: new Date(now.getTime() - 365 * 86400000) };

  const [total, rows] = await Promise.all([
    prisma.movie.count({ where }).catch(() => 0),
    prisma.movie
      .findMany({
        where,
        orderBy: stav === 'pripravujeme' ? [{ releaseDate: 'asc' }] : [{ releaseDate: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        take,
        select: { id: true, slug: true, title: true, poster: true, year: true, genres: true, releaseDate: true }
      })
      .catch(() => [])
  ]);

  const years = Array.from({ length: 8 }, (_, i) => String(now.getFullYear() + 1 - i));
  const q = (o: Partial<SP>) => {
    const m = { stav, zanr, rok, ...o };
    const p = new URLSearchParams();
    if (m.stav) p.set('stav', m.stav);
    if (m.zanr) p.set('zanr', m.zanr);
    if (m.rok) p.set('rok', m.rok);
    if (o.n) p.set('n', o.n);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  const word = isSeries ? (total === 1 ? 'seriál' : total < 5 ? 'seriály' : 'seriálů') : total === 1 ? 'film' : total < 5 ? 'filmy' : 'filmů';

  const Filter = ({ title, items }: { title: string; items: { label: string; href: string; on: boolean }[] }) => (
    <div className="kf-cat-f">
      <h4>{title}</h4>
      {items.map((it) => (
        <Link key={it.href + it.label} href={it.href} aria-current={it.on ? 'true' : undefined}>
          <i aria-hidden="true" />
          {it.label}
        </Link>
      ))}
    </div>
  );

  return (
    <div className="kf kf-dark kf-cat">
      <div className="kf-w">
        <div className="kf-ph">
          <h1>{isSeries ? 'Seriály' : 'Filmy'}</h1>
          <p>
            {total.toLocaleString('cs-CZ')} {word} v databázi KrálFilmu{zanr || rok || stav ? ' podle zvolených filtrů' : ''}.
          </p>
        </div>
        <div className="kf-cat-lay">
          <aside className="kf-cat-side">
            <Filter title="Stav" items={STATES.map((s) => ({ label: s.label, href: q({ stav: s.key }), on: s.key === stav }))} />
            <Filter title="Žánr" items={[{ label: 'Všechny žánry', href: q({ zanr: '' }), on: !zanr }, ...GENRES.map((g) => ({ label: valueLabel(g), href: q({ zanr: g }), on: g === zanr }))]} />
            <Filter title="Rok" items={[{ label: 'Všechny roky', href: q({ rok: '' }), on: !rok }, ...years.map((y) => ({ label: y, href: q({ rok: y }), on: y === rok }))]} />
          </aside>
          <div>
            {rows.length === 0 ? (
              <p className="kf-empty">Pro zvolené filtry jsme nic nenašli.</p>
            ) : (
              <div className="kf-grid kf-cat-grid">
                {rows.map((m) => {
                  const up = m.releaseDate && new Date(m.releaseDate) > now;
                  return (
                    <Link key={m.id} href={`/movie/${m.slug}`} className="kf-pc">
                      <div className="pi">
                        {m.poster && <img src={img(m.poster, 342)!} alt="" loading="lazy" />}
                        {up && <span className="bd v">{new Date(m.releaseDate!).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })}</span>}
                      </div>
                      <b>{m.title}</b>
                      <small>{[m.year, (m.genres || '').split(',').map((g) => valueLabel(g.trim())).filter(Boolean)[0]].filter(Boolean).join(' · ')}</small>
                    </Link>
                  );
                })}
              </div>
            )}
            {rows.length < total && (
              <div className="kf-more">
                <Link href={q({ n: String(take + STEP) })} className="kf-btn" scroll={false}>
                  Načíst další {isSeries ? 'seriály' : 'filmy'}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
