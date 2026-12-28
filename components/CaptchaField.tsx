'use client';

import { useState, useEffect, useCallback } from 'react';
import { IconRefresh } from './Icons';
import { useT } from './TranslationProvider';

export default function CaptchaField({
  en=false,answer,
  onAnswerChange,
  onTokenChange,
  variant = 'dark'
}: {
  en?:boolean;answer: string;
  onAnswerChange: (v: string) => void;
  onTokenChange: (token: string) => void;
  variant?: 'dark' | 'light'; // light = svetlé stránky (napr. /provozovatel)
}) {
  const light = variant === 'light';
  const t = useT();
  const [svg, setSvg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    onAnswerChange('');
    try {
      const res = await fetch('/api/captcha');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSvg(data.svg);
      onTokenChange(data.token);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <label className={light ? 'block text-sm font-semibold text-ink mb-2' : 'block text-sm text-white/70 mb-2'}>{t('auth.captcha_label')}</label>
      <div className="flex items-center gap-2 mb-2">
        <div className={`border ${light ? 'border-line' : 'border-white/15'} rounded overflow-hidden bg-white flex-none w-[200px] h-[70px] flex items-center justify-center`}>
          {loading ? (
            <span className="text-xs text-muted">{t('auth.captcha_nacitavam')}</span>
          ) : error ? (
            <span className="text-xs text-red-500 px-2 text-center">{t('auth.captcha_chyba')}</span>
          ) : (
            <div dangerouslySetInnerHTML={{ __html: svg }} />
          )}
        </div>
        <button
          type="button"
          onClick={load}
          title={en?'New code':'Načíst jiný kód'}
          aria-label={en?'New code':'Načíst jiný kód'}
          className={light ? 'w-9 h-9 rounded-full border border-line flex items-center justify-center text-muted hover:text-ink flex-none' : 'w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-white/60 hover:text-white hover:border-white/40 flex-none'}
        >
          <IconRefresh className="w-4 h-4" />
        </button>
      </div>
      <input
        className={light ? 'field-input' : 'w-full bg-black/35 border border-white/15 rounded px-3.5 py-2.5 text-white focus:outline-none focus:border-accent transition-colors'}
        value={answer}
        onChange={(e) => onAnswerChange(e.target.value)}
        placeholder={en?'Type the characters in the image':'Opíš znaky z obrázka'}
        autoComplete="off"
        required
      />
    </div>
  );
}
