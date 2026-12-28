import {englishGenre} from '@/lib/englishLabels';
import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { computePercent } from '@/lib/rating';
import { sharpImage } from '@/lib/imageQuality';
import { valueLabel } from '@/lib/valueLabels';



const RANKING_LIMIT = 100;

// Rebríček (spoločný pre všetkých návštevníkov) — počíta sa z agregovaných
// súčtov hodnotení, nie zo všetkých riadkov hodnotení, a ukladá sa do
// zdieľanej cache na 10 minút. Zobrazuje sa prvých 100 titulov.
const getRanking = unstable_cache(
  async (contentType: string) => {
    const agg = await prisma.rating.groupBy({
      by: ['movieId'],
      where: { seasonId: null, episodeId: null, movie: { approved: true, contentType, ...(contentType === 'Film' ? { seasons: { none: {} } } : {}) } },
      _avg: { value: true },
      _count: { _all: true }
    });
    const stats = new Map(agg.map((a) => [a.movieId, { avg: a._avg.value || 0, count: a._count._all }]));
    const movies = stats.size
      ? await prisma.movie.findMany({
          where: { id: { in: Array.from(stats.keys()) } },
          select: { id: true, slug: true, originalTitle:true,title: true, year: true, poster: true, countries: true, genres: true, director: true, cast: true }
        })
      : [];

    const ranked = movies
      .map((m) => {
        const st = stats.get(m.id) || { avg: 0, count: 0 };
        // computePercent pracuje s jednotlivými hodnoteniami — priemer zopakovaný
        // „počet“-krát dá rovnaký výsledok (rovnaký postup ako katalóg filtra).
        const values = Array.from({ length: st.count }, () => ({ value: st.avg }));
        return { ...m, ratingCount: st.count, percent: computePercent(values as any) as number | null };
      })
      .filter((m) => m.percent !== null)
      .sort((a, b) => (b.percent as number) - (a.percent as number) || b.ratingCount - a.ratingCount)
      .slice(0, RANKING_LIMIT);

    const allNames = Array.from(
      new Set(
        ranked.flatMap((m) => [
          ...(m.director ? m.director.split(',').map((x) => x.trim()) : []),
          ...(m.cast ? m.cast.split(',').map((x) => x.trim()).slice(0, 2) : [])
        ])
      )
    );
    const people = allNames.length
      ? await prisma.person.findMany({ where: { name: { in: allNames } }, select: { name: true, slug: true } })
      : [];
    return { ranked, people };
  },
  ['rebricky-v3'],
  { revalidate: 600, tags: ['rebricky'] }
);



// Žebříčky — schválený návrh č. 5: vľavo filtre (žáner, obdobie) a vysvetlenie, vpravo poradie.
const GENRES = ['Akčný', 'Sci-Fi', 'Horor', 'Dráma', 'Komédia', 'Thriller', 'Dobrodružný', 'Krimi'];
const PERIODS = [
  { key: '', label: 'Vše' },
  { key: 'letos', label: String(new Date().getFullYear()) },
  { key: 'loni', label: String(new Date().getFullYear() - 1) },
  { key: 'starsi', label: 'Starší' }
];
const img = (u: string | null, w: number) => (u ? sharpImage(u, w) || u : null);
const votes = (n: number) => `${n} ${n === 1 ? 'hlas' : n < 5 ? 'hlasy' : 'hlasů'}`;

export default async function RankingArchive(props: { searchParams: Promise<{ typ?: string; zanr?: string; obdobi?: string }> } & {en?:boolean}) {
  const en=!!props.en;
  const sp = await props.searchParams;
  const series = sp?.typ === 'serialy';
  const zanr = GENRES.includes(sp?.zanr || '') ? sp!.zanr! : '';
  const obdobi = PERIODS.some((p) => p.key === sp?.obdobi) ? sp!.obdobi! : '';
  const { ranked } = await getRanking(series ? 'Seriál' : 'Film');
  const y = new Date().getFullYear();
  const list = ranked.filter((m) => {
    if (zanr && !(m.genres || '').split(',').map((g) => g.trim()).includes(zanr)) return false;
    const my = Number(String(m.year || '').slice(0, 4));
    if (obdobi === 'letos' && my !== y) return false;
    if (obdobi === 'loni' && my !== y - 1) return false;
    if (obdobi === 'starsi' && !(my && my < y - 1)) return false;
    return true;
  });
  const q = (o: Record<string, string>) => {
    const m = { typ: series ? 'serialy' : '', zanr, obdobi, ...o };
    const p = new URLSearchParams(Object.entries(m).filter(([, v]) => v));
    const s = p.toString();
    return (en?'/en/rankings':'/rebricky')+(s?'?'+s:'');
  };

  return (
    <div className="kf kf-zeb">
      <div className="kf-w">
        <div className="kf-ph"><h1>{en?"Rankings":"Žebříčky"}</h1><p>{en?"Top movies and TV shows rated by our readers.":"Nejlépe hodnocené filmy a seriály podle hlasů čtenářů."}</p></div>
        <nav className="kf-pills" style={{ margin: '24px 0 28px' }} aria-label="Typ">
          <Link href={q({ typ: '' })} aria-current={!series ? 'page' : undefined}>{en?"Top movies":"Top filmy"}</Link>
          <Link href={q({ typ: 'serialy' })} aria-current={series ? 'page' : undefined}>{en?"Top TV shows":"Top seriály"}</Link>
        </nav>
        <div className="kf-zeb-lay">
          <aside className="kf-zeb-side">
            <div>
              <h4>{en?"Genre":"Žánr"}</h4>
              <div className="kf-chips">
                <Link href={q({ zanr: '' })} aria-current={!zanr ? 'true' : undefined}>{en?"All":"Vše"}</Link>
                {GENRES.map((g) => <Link key={g} href={q({ zanr: g })} aria-current={g === zanr ? 'true' : undefined}>{(en?englishGenre:valueLabel)(g)}</Link>)}
              </div>
            </div>
            <div>
              <h4>{en?"Period":"Období"}</h4>
              <div className="kf-chips">
                {PERIODS.map((p) => <Link key={p.key} href={q({ obdobi: p.key })} aria-current={p.key === obdobi ? 'true' : undefined}>{en?(p.key==='starsi'?'Earlier':p.key?p.label:'All'):p.label}</Link>)}
              </div>
            </div>
            <div className="kf-zeb-note">
              <b>{en?"How are titles ranked?":"Jak žebříček vzniká?"}</b>
              {en?'Rankings are based on average reader ratings.':'Pořadí určuje průměrné hodnocení čtenářů. Ohodnoťte film na jeho profilu a ovlivněte žebříček.'}
            </div>
          </aside>
          <ol className="kf-zeb-list">
            {list.length === 0 && <li className="kf-empty">{en?"No titles match your filters.":"Pro zvolené filtry zatím nic nemáme."}</li>}
            {list.map((m, i) => (
              <li key={m.id}>
                <Link href={`${en?'/en':''}/movie/${m.slug}`}>
                  <span className="n">{i + 1}</span>
                  {m.poster ? <img src={img(m.poster, 120)!} alt="" loading="lazy" /> : <span className="ph" />}
                  <span className="t">
                    <b>{en?m.originalTitle||m.title:m.title}</b>
                    <small>{[m.year, (m.genres || '').split(',').map((g) => (en?englishGenre:valueLabel)(g.trim())).filter(Boolean).slice(0, 2).join(', '), en?m.ratingCount+' votes':votes(m.ratingCount)].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className="p">{m.percent} %</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
