import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sharpImage } from '@/lib/imageQuality';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Diskuze' };

// Diskuze — schválený návrh č. 4: témy s plagátom filmu, o ktorom sú; najnovšia zvýraznená.
const ago = (d: Date) => {
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  if (m < 60) return `před ${Math.max(1, m)} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `před ${h} h`;
  if (h < 48) return 'včera';
  return d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
};
const odp = (n: number) => `${n} ${n === 1 ? 'odpověď' : n > 1 && n < 5 ? 'odpovědi' : 'odpovědí'}`;

export default async function DiskusiePage(props: { searchParams: Promise<{ razeni?: string }> }) {
  const sp = await props.searchParams;
  const session = await getServerSession(authOptions);
  const viewerId = (session?.user as any)?.id as string | undefined;
  const mode = sp?.razeni === 'aktivni' ? 'aktivni' : sp?.razeni === 'moje' && viewerId ? 'moje' : 'nove';

  const threads = await prisma.thread
    .findMany({
      where: mode === 'moje' ? { authorId: viewerId } : {},
      orderBy: mode === 'aktivni' ? { posts: { _count: 'desc' } } : { createdAt: 'desc' },
      take: 100,
      include: {
        author: { select: { id: true, name: true, avatar: true } },
        movie: { select: { title: true, slug: true, poster: true } },
        _count: { select: { posts: true } }
      }
    })
    .catch(() => []);

  return (
    <div className="kf kf-disc">
      <div className="kf-w">
        <div className="kf-disc-top">
          <div className="kf-ph"><h1>Diskuze</h1><p>Založte vlastní téma nebo se přidejte k debatě o filmech a seriálech.</p></div>
          <Link href={viewerId ? '/diskusie/new' : '/login?callbackUrl=/diskusie/new'} className="kf-btn">+ Nové téma</Link>
        </div>
        <nav className="kf-chips" aria-label="Řazení" style={{ marginBottom: 18 }}>
          <Link href="/diskusie" aria-current={mode === 'nove' ? 'true' : undefined}>Nejnovější</Link>
          <Link href="/diskusie?razeni=aktivni" aria-current={mode === 'aktivni' ? 'true' : undefined}>Nejaktivnější</Link>
          {viewerId && <Link href="/diskusie?razeni=moje" aria-current={mode === 'moje' ? 'true' : undefined}>Moje témata</Link>}
        </nav>
        {threads.length === 0 ? (
          <p className="kf-dempty">Zatím tu není žádné téma. Založte první.</p>
        ) : (
          <div className="kf-disc-list">
            {threads.map((t, i) => (
              <Link key={t.id} href={`/diskusie/${t.id}`} className={`kf-disc-it ${i === 0 && mode === 'nove' ? 'hot' : ''}`}>
                {t.movie?.poster ? <img src={sharpImage(t.movie.poster, 160) || t.movie.poster} alt="" /> : <span className="ph">{t.title.slice(0, 1)}</span>}
                <div>
                  <span className="fl">{t.movie?.title || 'Obecná diskuze'}</span>
                  <b>{t.title}</b>
                  <span className="mt">
                    {t.author.avatar ? <img src={sharpImage(t.author.avatar, 60) || t.author.avatar} alt="" className="av" /> : <span className="av">{t.author.name.slice(0, 1)}</span>}
                    {t.author.name} · {ago(new Date(t.createdAt))} · {odp(t._count.posts)}
                  </span>
                </div>
                <span className="bub"><b>{t._count.posts}</b><small>{t._count.posts === 1 ? 'odpověď' : 'odpovědí'}</small></span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
