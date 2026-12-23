'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DEFAULT_PRIVACY_CATEGORIES, parseConsentCookie } from '@/lib/privacyDefaults';

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? match[1] : null;
}

function writeConsentCookie(consent: Record<string, boolean>) {
  document.cookie = `privacy_consent=${encodeURIComponent(JSON.stringify(consent))}; path=/; max-age=31536000; SameSite=Lax`;
}

// Schválený návrh č. 3 — tmavý pás dole, zelené tlačidlá, 4 kategórie po česky.
export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [choices, setChoices] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    DEFAULT_PRIVACY_CATEGORIES.forEach((c) => (initial[c.key] = c.mandatory));
    return initial;
  });

  useEffect(() => {
    const raw = readCookie('privacy_consent');
    if (parseConsentCookie(raw) === null) setVisible(true);
  }, []);

  function save(consent: Record<string, boolean>) {
    writeConsentCookie(consent);
    setVisible(false);
    window.dispatchEvent(new Event('privacy-consent-updated'));
  }
  const all = (v: boolean) => {
    const o: Record<string, boolean> = {};
    DEFAULT_PRIVACY_CATEGORIES.forEach((c) => (o[c.key] = c.mandatory || v));
    save(o);
  };

  if (!visible) return null;

  return (
    <div className="kf-cookie" role="dialog" aria-label="Nastavení cookies">
      <div className="kf-cookie-in">
        <div className="kf-cookie-text">
          <b>Cookies na KrálFilmu</b>
          <p>
            Nezbytné cookies používáme vždy. Ostatní jen s tvým souhlasem. <Link href="/cookies">Více o cookies</Link>
          </p>
        </div>
        {settingsOpen && (
          <div className="kf-cookie-cats">
            {DEFAULT_PRIVACY_CATEGORIES.map((cat) => {
              const on = cat.mandatory || !!choices[cat.key];
              return (
                <button
                  key={cat.key}
                  type="button"
                  disabled={cat.mandatory}
                  aria-pressed={on}
                  title={cat.description}
                  onClick={() => setChoices((p) => ({ ...p, [cat.key]: !p[cat.key] }))}
                  className={on ? 'on' : ''}
                >
                  <i aria-hidden="true" />
                  {cat.title}
                  {cat.mandatory && <small>vždy</small>}
                </button>
              );
            })}
          </div>
        )}
        <div className="kf-cookie-btns">
          {settingsOpen ? (
            <button type="button" className="acid" onClick={() => save(choices)}>Uložit výběr</button>
          ) : (
            <button type="button" className="ghost" onClick={() => setSettingsOpen(true)}>Nastavit</button>
          )}
          <button type="button" className="ghost" onClick={() => all(false)}>Jen nezbytné</button>
          <button type="button" className="acid" onClick={() => all(true)}>Přijmout vše</button>
        </div>
      </div>
    </div>
  );
}
