// Návratnosť filmu: celosvetové tržby ÷ výrobný rozpočet (schválený Box Office návrh).
// Zisk od 2,5× (pokryje marketing, distribúciu a podiel kín), megahit od 5×.
export type ReturnStatus = { x: number; label: string; tone: 'red' | 'vio' | 'acid' | 'mega'; seg: number };

export function returnStatus(worldwide: number | null | undefined, budget: number | null | undefined, newRelease = false): ReturnStatus | null {
  if (!worldwide || !budget || budget <= 0) return null;
  const x = worldwide / budget;
  if (x >= 5) return { x, label: 'Megahit', tone: 'mega', seg: 4 };
  if (x >= 2.5) return { x, label: 'V zisku', tone: 'acid', seg: 3 };
  if (x >= 1) return { x, label: 'Rozpočet pokryt', tone: 'vio', seg: 2 };
  return { x, label: newRelease ? 'Zatím ve ztrátě' : 'Ve ztrátě', tone: 'red', seg: 1 };
}

export const fmtX = (x: number) => `${x.toLocaleString('cs-CZ', { maximumFractionDigits: 1, minimumFractionDigits: x < 10 ? 1 : 0 })}×`;

export function money(v: number | null | undefined): string {
  if (v === null || v === undefined || !isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a >= 1e9) return `$${(v / 1e9).toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} mld.`;
  if (a >= 1e6) return `$${(v / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} mil.`;
  if (a >= 1e3) return `$${Math.round(v / 1e3)} tis.`;
  return `$${v}`;
}

export const RETURN_NOTE = 'Návratnost = celosvětové tržby ÷ výrobní rozpočet. Zisk od 2,5× (pokrývá marketing, distribuci a podíl kin), megahit od 5×.';
