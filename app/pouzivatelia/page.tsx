import Link from 'next/link';
import { getCachedUserRankings } from '@/lib/cachedGeneralData';
import { prisma } from '@/lib/prisma';
import { sharpImage } from '@/lib/imageQuality';
import { valueLabel } from '@/lib/valueLabels';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Uživatelé' };

// Uživatelé — schválený návrh č. 1: riadky s poradím, avatarom, menom a stĺpcami Hodnocení / Komentáře / Karma.
export default async function UsersPage(props: { searchParams: Promise<{ sort?: string }> }) {
  const sp = await props.searchParams;
  const sort = sp?.sort === 'karma' ? 'karma' : sp?.sort === 'novacci' ? 'novacci' : 'activity';
  const all = await getCachedUserRankings();
  const ranked = all
    .filter((u) => sort === 'novacci' || u.total > 0 || u.karma > 0)
    .sort((a, b) => {
      if (sort === 'novacci') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sort === 'karma') {
        if (a.role === 'ADMIN' && b.role !== 'ADMIN') return -1;
        if (b.role === 'ADMIN' && a.role !== 'ADMIN') return 1;
        return b.karma - a.karma;
      }
      return b.total - a.total;
    })
    .slice(0, 100);

  // Obľúbené žánre (dva najčastejšie z hodnotených filmov) — jeden dopyt pre zobrazených.
  const ids = ranked.map((u) => u.id);
  const rated = ids.length
    ? await prisma.rating.findMany({ where: { userId: { in: ids }, seasonId: null, episodeId: null }, select: { userId: true, movie: { select: { genres: true } } }, take: 5000 }).catch(() => [])
    : [];
  const genreCount = new Map<string, Map<string, number>>();
  for (const r of rated) {
    const m = genreCount.get(r.userId) || new Map<string, number>();
    for (const g of (r.movie?.genres || '').split(',').map((x) => x.trim()).filter(Boolean)) m.set(g, (m.get(g) || 0) + 1);
    genreCount.set(r.userId, m);
  }
  const topGenres = (id: string) =>
    Array.from(genreCount.get(id)?.entries() || [])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([g]) => valueLabel(g))
      .join(' · ');

  return (
    <div className="kf kf-users">
      <div className="kf-w">
        <div className="kf-users-top">
          <div className="kf-ph"><h1>Uživatelé</h1><p>Nejaktivnější čtenáři KrálFilmu podle hodnocení, komentářů a příspěvků v diskuzi.</p></div>
          <nav className="kf-pills" aria-label="Řazení">
            <Link href="/pouzivatelia" aria-current={sort === 'activity' ? 'page' : undefined}>Podle aktivity</Link>
            <Link href="/pouzivatelia?sort=karma" aria-current={sort === 'karma' ? 'page' : undefined}>Podle karmy</Link>
            <Link href="/pouzivatelia?sort=novacci" aria-current={sort === 'novacci' ? 'page' : undefined}>Nováčci</Link>
          </nav>
        </div>
        {ranked.length === 0 ? (
          <p className="kf-empty">Zatím nikdo nepřispěl.</p>
        ) : (
          <>
            <div className="kf-users-hd"><span>#</span><span /><span>Uživatel</span><span>Hodnocení</span><span>Komentáře</span><span>Karma</span></div>
            {ranked.map((u, i) => (
              <Link key={u.id} href={`/profile/${u.id}`} className={`kf-users-row ${i === 0 && sort !== 'novacci' ? 'first' : ''}`}>
                <span className="n">{i + 1}</span>
                {u.avatar ? <img src={sharpImage(u.avatar, 120) || u.avatar} alt="" /> : <span className="av">{u.name.slice(0, 1).toUpperCase()}</span>}
                <span className="t">
                  <b>{u.name}</b>
                  {(u.role === 'ADMIN' || u.isEditor) && <span className="kf-tag">Redakce</span>}
                  <small>Členem od {new Date(u.createdAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' })}{topGenres(u.id) ? ` · ${topGenres(u.id)}` : ''}</small>
                </span>
                <span className="c"><b>{u._count.ratings}</b><small>hodnocení</small></span>
                <span className="c"><b>{u._count.comments}</b><small>komentářů</small></span>
                <span className="c"><b>{u.role === 'ADMIN' ? '∞' : u.karma}</b><small>karma</small></span>
              </Link>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
