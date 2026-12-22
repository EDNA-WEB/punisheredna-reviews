// Časové údaje spravodajského portálu — vždy v pražskom čase (server aj
// prehliadač ukážu to isté, nič neskáče pri načítaní stránky).
const TZ = 'Europe/Prague';
export const pragueDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ });
export const clock = (iso: string) => new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: TZ });

export function dayLabel(iso: string, now = new Date()) {
  const d = new Date(iso);
  const day = pragueDay(d);
  if (day === pragueDay(now)) return 'Dnes';
  if (day === pragueDay(new Date(now.getTime() - 86400000))) return 'Včera';
  const s = d.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// „14:32“ dnes, „včera 18:05“, inak „20. 12. 18:05“.
export function stamp(iso: string, now = new Date()) {
  const d = new Date(iso);
  const day = pragueDay(d);
  if (day === pragueDay(now)) return clock(iso);
  if (day === pragueDay(new Date(now.getTime() - 86400000))) return `včera ${clock(iso)}`;
  return `${d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: TZ })} ${clock(iso)}`;
}

export function todayLong(now = new Date()) {
  const s = now.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// „před 5 minutami“, „před 3 hodinami“, potom „včera 18:05“ / „20. 12. 18:05“.
export function ago(iso: string, now = new Date()) {
  const min = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'právě teď';
  if (min < 60) return min === 1 ? 'před minutou' : `před ${min} minutami`;
  const h = Math.floor(min / 60);
  if (h < 12) return h === 1 ? 'před hodinou' : `před ${h} hodinami`;
  return stamp(iso, now);
}
