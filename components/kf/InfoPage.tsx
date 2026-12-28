import Link from 'next/link';
import type React from 'react';
import { fixLegalText } from '@/lib/legalText';

// Informačné stránky — schválený návrh č. 4: vľavo karty 4 stránok, v strede text,
// vpravo „Na této stránce“.
const DOCS = [
  { key:'redakce',href:'/redakce',title:'Redakce',sub:'Autoři a zdroje' },
  { key: 'provozovatel', href: '/provozovatel', title: 'Provozovatel', sub: 'Kontakt na redakci' },
  { key: 'pravidla', href: '/pravidla', title: 'Pravidla', sub: 'Jak web funguje' },
  { key: 'zasady', href: '/zasady-ochrany-udajov', title: 'Ochrana údajů', sub: 'Jak chráníme data' },
  { key: 'cookies', href: '/cookies', title: 'Cookies', sub: 'Nastavení souhlasu' }
] as const;

export type InfoSection = { id: string; title: string; body: React.ReactNode };

function isHeading(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 60) return false;
  const letters = t.replace(/[^\p{L}]/gu, '');
  return letters.length >= 3 && letters === letters.toUpperCase();
}
const nice = (h: string) => {
  const t = h.trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Prevedie text z administrácie (nadpisy VEĽKÝMI písmenami) na sekcie.
export function sectionsFromText(raw: string): { intro: string[]; sections: InfoSection[] } {
  const lines = fixLegalText(raw).split('\n');
  const intro: string[] = [];
  const sections: { id: string; title: string; lines: string[] }[] = [];
  let first = true;
  for (const line of lines) {
    if (isHeading(line)) {
      if (first && sections.length === 0 && intro.length === 0) { first = false; continue; } // úvodný nadpis = názov stránky
      sections.push({ id: slug(line), title: nice(line), lines: [] });
    } else if (line.trim()) {
      (sections.length ? sections[sections.length - 1].lines : intro).push(line.trim());
    }
    first = false;
  }
  return {
    intro,
    sections: sections.map((s) => ({ id: s.id, title: s.title, body: <>{s.lines.map((l, i) => <p key={i}>{l}</p>)}</> }))
  };
}

export default function InfoPage({ doc, title, updated, intro, sections, children,en=false }: { en?:boolean;doc: (typeof DOCS)[number]['key']; title: string; updated?: string; intro?: string[]; sections: InfoSection[]; children?: React.ReactNode }) {
  return (
    <div className="kf kf-info">
      <div className="kf-w">
        <div className="kf-ph kf-info-ph">
          <h1>{title}</h1>
          {updated && <span className="kf-tag">{updated}</span>}
        </div>
        <div className="kf-info-grid">
          <nav className="kf-info-docs" aria-label={en?'Information':'Informace'}>
            {(en?DOCS.map((d,i)=>({...d,href:i===1?'/en/contact':d.href,title:['Editorial team (CS)','Publisher','Rules (CS)','Privacy (CS)','Cookies (CS)'][i],sub:['Authors and sources','Contact the editors','Community guidelines','How we use data','Consent settings'][i]})):DOCS).map((d) => (
              <Link key={d.key} href={d.href} aria-current={d.key === doc ? 'page' : undefined}>
                {d.title}
                <small>{d.sub}</small>
              </Link>
            ))}
          </nav>
          <div className="kf-info-text">
            {intro?.map((p, i) => <p key={i} className="lead">{p}</p>)}
            {sections.map((s) => (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                {s.body}
              </section>
            ))}
            {children}
          </div>
          {sections.length > 1 && (
            <nav className="kf-info-toc" aria-label="Na této stránce">
              <h4>Na této stránce</h4>
              {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
