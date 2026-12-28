import { weeklyTop10 } from '../../lib/imdbChart.mjs';
// Bot „Top 10 tento týden“ — spúšťa ho GitHub Actions (.github/workflows/top10.yml).
// Raz za 6 hodín stiahne aktuálny týždenný rebríček (15 titulov — keby
// niektorý nešlo pridať, na webe sa aj tak zobrazí plných 10) a pošle ho webu
// na /api/cron/top10. Keď sťahovanie zlyhá, na webe ostane posledný rebríček.
//
// Premenné prostredia: SITE_URL, CRON_SECRET, FORCE ("true" = bez čakania na 24 h)

const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');
const CRON_SECRET = process.env.CRON_SECRET || '';
const FORCE = process.env.FORCE === 'true';


if (!SITE_URL || !CRON_SECRET) {
  console.error('Chýba SITE_URL alebo CRON_SECRET v GitHub Secrets.');
  process.exit(1);
}
const auth = { Authorization: `Bearer ${CRON_SECRET}` };

async function importMissing() {
  for (let round = 1; round <= 10; round++) {
    const res = await fetch(`${SITE_URL}/api/cron/top10?krok=import`, { method: 'POST', headers: auth });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Import zlyhal: ${res.status} ${data.error || ''}`);
    (data.imported || []).forEach((t) => console.log(`  pridané: ${t}`));
    (data.failed || []).forEach((t) => console.log(`  nepodarilo sa pridať: ${t}`));
    if (!data.pending) return;
  }
}

try {
  const response = await fetch(`${SITE_URL}/api/cron/top10`, { headers: auth });
  if (!response.ok) throw Error('Status HTTP '+response.status);
  const st = await response.json();
  if(typeof st.due!=='boolean')throw Error('Invalid status');
  console.log(`Posledná aktualizácia: ${st.updatedAt || 'nikdy'}`);
  if (!FORCE && !st.due) {
    if (st.pending) await importMissing();
    else console.log('Rebríček je aktuálny, nič sa nesťahuje.');
    process.exit(0);
  }
  const items = await weeklyTop10();
  if(items.length<10)throw Error('Incomplete IMDb chart');
  items.forEach((i, n) => console.log(`  ${n + 1}. ${i.title}${i.year ? ` (${i.year})` : ''}`));
  const res = await fetch(`${SITE_URL}/api/cron/top10`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Web odmietol dáta: ${res.status} ${data.error || ''}`);
  console.log(`Uložené: ${data.saved}, už v databáze: ${data.matched}, na doplnenie: ${data.pending}`);
  (data.unresolved || []).forEach((t) => console.log(`  nenájdené na TMDb: ${t}`));
  if (data.pending) await importMissing();
  console.log('Hotovo.');
} catch (error) {
  console.error('Chyba:', error.message);
  process.exit(1);
}
