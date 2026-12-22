import Link from 'next/link';
import { loadNewsPortal, type PortalItem, type CriticReview } from '@/lib/newsPortal';
import { ago } from '@/components/portal/time';
import { KrImg, Score } from '@/components/portal/bits';

export const dynamic = 'force-dynamic';

// ---------------------------------------------------------------------------
// Úvodná stránka KrálFilmu.cz v štýle filmového magazínu:
//  1) tmavá plocha — hlavná zpráva s titulkom v obrázku, 3 ďalšie zprávy
//     a vpravo časová os „Nejnovější“,
//  2) biela plocha — Populární, Recenze (s hodnotením /10), Další zprávy
//     + bočný stĺpec Nejčtenější.
// ---------------------------------------------------------------------------

const W = 'max-w-[1080px] mx-auto px-4 sm:px-5';

function OverlayCard({ n, big = false }: { n: PortalItem; big?: boolean }) {
  return (
    <Link href={`/news/${n.slug}`} className="group relative block rounded-[4px] overflow-hidden">
      <KrImg src={big ? n.imageLarge : n.image} className={`kr-shade ${big ? 'aspect-[4/3] sm:aspect-[3/2]' : 'aspect-[16/10] sm:aspect-[4/5]'}`} />
      <h3 className={`kr-cond absolute left-0 right-0 bottom-0 font-bold text-white ${big ? 'p-4 sm:p-5 text-[26px] sm:text-[40px] leading-[1.18]' : 'p-3.5 text-[19px] sm:text-[20px] leading-[1.2]'}`}>
        <span className={big ? '' : 'line-clamp-3'}>{n.title}</span>
      </h3>
    </Link>
  );
}

function ReviewCard({ r }: { r: CriticReview }) {
  return (
    <Link href={`/movie/${r.movie.slug}`} className="group block min-w-0">
      <div className="relative">
        <KrImg src={r.movie.poster} className="aspect-[2/3] rounded-[4px]" />
        {r.rating !== null && <Score stars={r.rating} className="absolute left-2.5 top-2.5 shadow" />}
      </div>
      <h3 className="kr-cond font-bold text-[19px] sm:text-[21px] leading-[1.2] mt-3 group-hover:text-[color:var(--kr-gold-dark)] transition-colors">
        {r.movie.title} <span className="text-[color:var(--kr-muted)] font-semibold">| Recenze</span>
      </h3>
      <p className="text-[14.5px] leading-[1.5] text-[color:var(--kr-text)] mt-1.5 line-clamp-3">{r.excerpt}</p>
      <div className="mt-2 text-[12.5px] kr-muted">
        Autor <span className="font-bold text-[color:var(--kr-ink)]">{r.author.name}</span>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const { lead, top, stream, mostRead, reviews, total } = await loadNewsPortal();

  if (!lead) {
    return <div className="kr py-24 text-center kr-muted">Zatím tu nejsou žádné zprávy.</div>;
  }

  const cards = top.slice(0, 3);
  const latest = [...top.slice(3), ...stream].slice(0, 7);
  const rest = [...top.slice(3), ...stream].slice(7);
  const popular = mostRead.slice(0, 4);

  return (
    <div className="kr">
      {/* 1 — tmavá plocha */}
      <section className="kr-dark" aria-label="Hlavní zprávy">
        <div className={`${W} py-4 sm:py-5 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-5 lg:gap-7`}>
          <div className="min-w-0">
            <OverlayCard n={lead} big />
            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {cards.map((n) => (
                <OverlayCard key={n.id} n={n} />
              ))}
            </div>
          </div>

          <aside className="min-w-0" aria-label="Nejnovější">
            <h2 className="kr-cond font-bold text-[22px] uppercase text-white mt-1 mb-4">Nejnovější</h2>
            <ol className="kr-timeline">
              {latest.map((n) => (
                <li key={n.id} className="pb-3.5 mb-3.5 border-b border-[#3a3a3a] last:border-0 last:mb-0">
                  <Link href={`/news/${n.slug}`} className="group grid grid-cols-[minmax(0,1fr)_118px] gap-3 items-start">
                    <span className="min-w-0">
                      <span className="block text-[12px] text-[#bbb]">{ago(n.publishedAt)}</span>
                      <span className="kr-cond block font-bold text-[16.5px] leading-[1.22] text-white mt-1 line-clamp-3 group-hover:text-[color:var(--kr-gold)] transition-colors">{n.title}</span>
                    </span>
                    <KrImg src={n.image} className="aspect-[16/10] rounded-[4px]" />
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      {/* 2 — biela plocha */}
      <div className={W}>
        {popular.length > 0 && (
          <section className="pt-8" aria-label="Populární">
            <h2 className="kr-label">Populární zprávy</h2>
            <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">
              {popular.map((n) => (
                <Link key={n.id} href={`/news/${n.slug}`} className="group block min-w-0">
                  <KrImg src={n.image} className="aspect-[16/9] rounded-[4px]" />
                  <h3 className="kr-cond font-bold text-[17px] sm:text-[18px] leading-[1.22] mt-2 line-clamp-3 group-hover:text-[color:var(--kr-gold-dark)] transition-colors">{n.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        )}

        {reviews.length > 0 && (
          <section className="pt-10 sm:pt-12" aria-label="Recenze">
            <div className="flex items-end justify-between gap-4 border-b-[3px] border-black pb-2">
              <h2 className="kr-h2">Recenze</h2>
              <Link href="/recenze" className="text-[14px] font-bold hover:text-[color:var(--kr-gold-dark)] pb-1">
                Všechny recenze ›
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-7">
              {reviews.slice(0, 4).map((r) => (
                <ReviewCard key={r.id} r={r} />
              ))}
            </div>
          </section>
        )}

        <div className="pt-10 sm:pt-12 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-10">
          <section className="min-w-0" aria-label="Další zprávy">
            <div className="border-b-[3px] border-black pb-2">
              <h2 className="kr-h2">Další zprávy</h2>
            </div>
            <div className="divide-y divide-[color:var(--kr-rule)]">
              {rest.map((n) => (
                <Link key={n.id} href={`/news/${n.slug}`} className="group grid grid-cols-[120px_minmax(0,1fr)] sm:grid-cols-[250px_minmax(0,1fr)] gap-4 sm:gap-5 py-5">
                  <KrImg src={n.image} className="aspect-[16/10] sm:aspect-[16/9] rounded-[4px]" />
                  <div className="min-w-0">
                    <h3 className="kr-cond font-bold text-[18px] sm:text-[24px] leading-[1.18] group-hover:text-[color:var(--kr-gold-dark)] transition-colors">{n.title}</h3>
                    {n.summary && <p className="hidden sm:block text-[15px] leading-[1.55] text-[color:var(--kr-text)] mt-2 line-clamp-2">{n.summary}</p>}
                    <div className="mt-2 text-[12.5px] kr-muted">
                      {ago(n.publishedAt)}
                      {n.comments > 0 ? ` · ${n.comments} komentářů` : ''}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            {total > 35 && (
              <Link href="/novinky?page=2" className="mt-6 flex items-center justify-center h-12 rounded-[4px] bg-black text-white text-[14px] font-bold uppercase tracking-[.05em] hover:bg-[color:var(--kr-gold)] hover:text-black transition-colors">
                Načíst další zprávy
              </Link>
            )}
          </section>

          <aside className="min-w-0" aria-label="Nejčtenější">
            <div className="lg:sticky lg:top-[110px]">
              <div className="border-b-[3px] border-black pb-2">
                <h2 className="kr-h2">Nejčtenější</h2>
              </div>
              <ol className="divide-y divide-[color:var(--kr-rule)]">
                {mostRead.map((n, i) => (
                  <li key={n.id}>
                    <Link href={`/news/${n.slug}`} className="group flex gap-3.5 py-4">
                      <span className="kr-cond font-extrabold text-[34px] leading-[.9] w-7 flex-none text-[color:var(--kr-gold)]">{i + 1}</span>
                      <span className="kr-cond font-bold text-[17px] leading-[1.22] group-hover:text-[color:var(--kr-gold-dark)] transition-colors line-clamp-3">{n.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
