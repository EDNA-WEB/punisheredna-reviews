'use client';

import { useState, useRef } from 'react';
import {moneyEN} from '@/lib/englishLabels';
import { formatMoney } from '@/lib/boxOffice';

type MovieOption = { id: string; title: string; year: string | null; poster: string | null };
type CompareData = {
  movie: MovieOption & { budget: number | null; marketingBudget: number | null; boxOffice: number | null };
  releaseYear: number;
  stats: {
    earned: number;
    totalCost: number;
    studioTheatricalRevenue: number;
    ancillaryRevenue: number;
    totalStudioRevenue: number;
    profit: number;
    profitable: boolean;
  } | null;
  adjusted: {
    earned: number;
    totalCost: number;
    studioTheatricalRevenue: number;
    ancillaryRevenue: number;
    totalStudioRevenue: number;
    profit: number;
  } | null;
  profitRatio: number | null;
};

function MoviePicker({ label, onPick, picked,en=false }: { en?:boolean;label: string; onPick: (m: MovieOption) => void; picked: MovieOption | null }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MovieOption[]>([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      const res = await fetch(`/api/box-office/search?q=${encodeURIComponent(value)}`);
      if (res.ok) setResults(await res.json());
    }, 250);
  }

  if (picked) {
    return (
      <div className="border border-line rounded-xl p-3 flex items-center gap-3">
        <div className="w-10 h-14 rounded bg-surface bg-cover bg-center flex-none" style={picked.poster ? { backgroundImage: `url('${picked.poster}')` } : undefined} />
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted">{label}</div>
          <div className="text-sm font-semibold text-ink truncate">{picked.title} {picked.year && <span className="text-muted font-normal">· {picked.year}</span>}</div>
        </div>
        <button type="button" onClick={() => onPick(null as any)} className="text-muted hover:text-danger text-xs flex-none">{en?"Change":"Změnit"}</button>
      </div>
    );
  }

  return (
    <div className="relative">
      <label className="block text-xs font-semibold text-ink mb-1.5">{label}</label>
      <input
        className="field-input"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={en?"Search for a movie…":"Hledej film podle názvu…"}
      />
      {open && results.length > 0 && (
        <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-card border border-line rounded-xl shadow-lg overflow-hidden max-h-64 overflow-y-auto">
          {results.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onPick(m);
                setQuery('');
                setResults([]);
              }}
              className="w-full flex items-center gap-2.5 p-2.5 hover:bg-surface text-left"
            >
              <div className="w-8 h-11 rounded bg-surface bg-cover bg-center flex-none" style={m.poster ? { backgroundImage: `url('${m.poster}')` } : undefined} />
              <span className="text-sm text-ink truncate">{m.title} {m.year && <span className="text-muted">· {m.year}</span>}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ label, a, b, aBetter, bBetter }: { label: string; a: string; b: string; aBetter?: boolean; bBetter?: boolean }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] gap-3 py-2 border-b border-line last:border-b-0 items-center">
      <div className={`text-sm text-right ${aBetter ? 'font-bold text-emerald-600' : 'text-ink'}`}>{a}</div>
      <div className="text-[11px] text-muted uppercase tracking-wide px-2 whitespace-nowrap">{label}</div>
      <div className={`text-sm text-left ${bBetter ? 'font-bold text-emerald-600' : 'text-ink'}`}>{b}</div>
    </div>
  );
}

export default function BoxOfficeCompareTool({en=false}:{en?:boolean}={}) {
  const cash=en?moneyEN:formatMoney;
  const [pickedA, setPickedA] = useState<MovieOption | null>(null);
  const [pickedB, setPickedB] = useState<MovieOption | null>(null);
  const [data, setData] = useState<{ a: CompareData; b: CompareData } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function compare(a: MovieOption, b: MovieOption) {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/box-office/compare?a=${a.id}&b=${b.id}`);
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setData(result);
    } catch (err: any) {
      setError(err.message || 'Porovnanie zlyhalo.');
    } finally {
      setLoading(false);
    }
  }

  function pickA(m: MovieOption | null) {
    setPickedA(m);
    setData(null);
    if (m && pickedB) compare(m, pickedB);
  }
  function pickB(m: MovieOption | null) {
    setPickedB(m);
    setData(null);
    if (pickedA && m) compare(pickedA, m);
  }

  return (
    <div>
      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <MoviePicker en={en} label={en?"First movie":"Prvý film"} picked={pickedA} onPick={pickA} />
        <MoviePicker en={en} label={en?"Second movie":"Druhý film"} picked={pickedB} onPick={pickB} />
      </div>

      {loading && <p className="text-sm text-muted">{en?"Comparing…":"Porovnávam…"}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}

      {data && data.a.stats && data.b.stats && data.a.adjusted && data.b.adjusted && (
        <div className="border border-line rounded-xl p-5 bg-card">
          <div className="grid grid-cols-[1fr_auto_1fr] gap-3 mb-4 items-end">
            <div className="text-right">
              <div className="font-display font-bold text-ink">{data.a.movie.title}</div>
              <div className="text-xs text-muted">{data.a.releaseYear}</div>
            </div>
            <div className="text-xs text-muted px-2">vs</div>
            <div className="text-left">
              <div className="font-display font-bold text-ink">{data.b.movie.title}</div>
              <div className="text-xs text-muted">{data.b.releaseYear}</div>
            </div>
          </div>

          {data.a.releaseYear !== data.b.releaseYear && (
            <p className="text-xs text-muted text-center mb-3 pb-3 border-b border-line">
              {en?"Figures are adjusted for inflation to compare different release years.":"Filmy vznikly v různých letech — pro férové porovnání jsou částky níže přepočtené na dnešní hodnotu peněz (inflace)."}
            </p>
          )}

          {(() => {
            // Prepočet na dnešnú hodnotu má zmysel LEN keď filmy vznikli v
            // rôznych rokoch — pri rovnakom roku porovnávame pôvodné sumy
            // priamo, žiadny prepočet netreba a labely to nemajú zavádzajúco naznačovať.
            const sameYear = data.a.releaseYear === data.b.releaseYear;
            const av = sameYear ? data.a.stats! : data.a.adjusted!;
            const bv = sameYear ? data.b.stats! : data.b.adjusted!;
            const suffix = en?(sameYear?'':' (today)'):sameYear ? '' : ' (dnes)';
            return (
              <>
                <Row label={(en?"Budget":"Rozpočet")+suffix} a={cash(av.totalCost)} b={cash(bv.totalCost)} />
                <Row
                  label={(en?"Theatrical gross":"Tržby z kin")+suffix}
                  a={cash(av.earned)}
                  b={cash(bv.earned)}
                  aBetter={av.earned > bv.earned}
                  bBetter={bv.earned > av.earned}
                />
                <Row label={(en?"Studio share":"Podíl studia z kin")+suffix} a={cash(av.studioTheatricalRevenue)} b={cash(bv.studioTheatricalRevenue)} />
                <Row label={(en?"Ancillary revenue":"Sekundárne príjmy")+suffix} a={cash(av.ancillaryRevenue)} b={cash(bv.ancillaryRevenue)} />
                <Row
                  label={(en?"Studio profit":"Zisk štúdia")+suffix}
                  a={cash(av.profit)}
                  b={cash(bv.profit)}
                  aBetter={av.profit > bv.profit}
                  bBetter={bv.profit > av.profit}
                />
              </>
            );
          })()}

          <Row
            label={en?"Return (profit / costs)":"Návratnosť (zisk / náklady)"}
            a={data.a.profitRatio !== null ? `${(data.a.profitRatio * 100).toFixed(0)} %` : '—'}
            b={data.b.profitRatio !== null ? `${(data.b.profitRatio * 100).toFixed(0)} %` : '—'}
            aBetter={data.a.profitRatio !== null && data.b.profitRatio !== null && data.a.profitRatio > data.b.profitRatio}
            bBetter={data.a.profitRatio !== null && data.b.profitRatio !== null && data.b.profitRatio > data.a.profitRatio}
          />

          <div className="mt-4 pt-4 border-t border-line text-center">
            {data.a.profitRatio !== null && data.b.profitRatio !== null ? (
              <p className="text-sm font-semibold text-ink">
                {en?(data.a.profitRatio===data.b.profitRatio?'Both movies earned the same return.':(data.a.profitRatio>data.b.profitRatio?data.a.movie.title:data.b.movie.title)+' earned the higher return on cost.'):data.a.profitRatio === data.b.profitRatio
                  ? 'Oba filmy dosáhly stejné návratnosti vzhledem ke svým nákladům.'
                  : `${data.a.profitRatio > data.b.profitRatio ? data.a.movie.title : data.b.movie.title} byl úspěšnější — vyšší návratnost vzhledem k nákladům${
                      data.a.releaseYear !== data.b.releaseYear ? ', prepočítané na dnešnú hodnotu peňazí' : ''
                    }.`}
              </p>
            ) : (
              <p className="text-sm text-muted">{en?"Insufficient data for a comparison.":"Na jednoznačné porovnanie chýbajú niektoré údaje."}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
