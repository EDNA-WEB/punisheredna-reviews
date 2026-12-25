'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/TranslationProvider';
import { IconLock } from '@/components/Icons';

// Druhý krok prihlásenia (dvojfaktorové overenie) — rovnaká tmavá karta ako
// prihlásenie. 6 políčok pre kód z aplikácie, alebo záložný kód.
export default function TwoFactorLoginStep({
  onSubmit,
  onBack
}: {
  onSubmit: (code: string) => Promise<string | null>; // vráti chybovú hlášku alebo null
  onBack: () => void;
}) {
  const t = useT();
  const [backupMode, setBackupMode] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const sending = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, [backupMode]);

  async function send(value: string) {
    if (sending.current) return; // automatické odoslanie + Enter nesmú poslať kód dvakrát
    sending.current = true;
    setLoading(true);
    setError('');
    let err: string | null = null;
    try {
      err = await onSubmit(value);
    } catch {
      err = t('auth.chyba_nespravne_udaje');
    }
    if (err) {
      setError(err);
      setCode('');
      setLoading(false);
      sending.current = false;
      inputRef.current?.focus();
    }
  }

  function changeDigits(v: string) {
    const digits = v.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6) send(digits);
  }

  return (
    <div className="kf-2fa">
      <h1 className="kf-auth-h">Ověření</h1>
      <div className="kf-2fa-lead">
        <span className="kf-2fa-ic"><IconLock className="w-5 h-5" /></span>
        <p>
          {backupMode
            ? 'Zadejte jeden ze záložních kódů, které jste si uložili při zapnutí dvoufázového ověření.'
            : 'Zadejte 6místný kód z ověřovací aplikace (Google Authenticator, Microsoft Authenticator a podobně).'}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code) send(code);
        }}
        className="kf-fm"
      >
        {backupMode ? (
          <label className="kf-f">
            Záložní kód
            <input
              ref={inputRef}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 12))}
              placeholder="XXXX-XXXX"
              autoComplete="off"
              spellCheck={false}
              className="kf-2fa-backup"
            />
          </label>
        ) : (
          <label className="kf-2fa-code">
            <div className="kf-2fa-digits" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className={`${code[i] ? 'on' : ''} ${i === Math.min(code.length, 5) && !loading ? 'cur' : ''}`}>
                  {code[i] || ''}
                </span>
              ))}
            </div>
            <input
              ref={inputRef}
              value={code}
              onChange={(e) => changeDigits(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="Kód z aplikace"
            />
          </label>
        )}

        {error && <div className="kf-fm-err">{error}</div>}

        <button type="submit" disabled={loading || !code} className="kf-btn kf-fm-submit">
          {loading ? 'Ověřuji…' : 'Ověřit a přihlásit'}
        </button>
      </form>

      <div className="kf-2fa-links">
        <button
          type="button"
          onClick={() => {
            setBackupMode((v) => !v);
            setCode('');
            setError('');
          }}
        >
          {backupMode ? 'Použít kód z aplikace' : 'Použít záložní kód'}
        </button>
        <button type="button" onClick={onBack} className="muted">Zpět na přihlášení</button>
      </div>
    </div>
  );
}
