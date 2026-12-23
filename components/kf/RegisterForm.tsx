'use client';

import { useState } from 'react';
import Link from 'next/link';
import CaptchaField from '@/components/CaptchaField';
import { useT } from '@/components/TranslationProvider';

export default function RegisterForm() {
  const t = useT();
  const registrationsEnabled = true;
  const [nickname, setNickname] = useState('');
  const [website, setWebsite] = useState('');
  const [formLoadedAt] = useState(() => Date.now());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);


  const passwordChecks = [
    { label: 'aspoň 8 znaků', valid: password.length >= 8 },
    { label: 'velké písmeno', valid: /[A-Z]/.test(password) },
    { label: 'malé písmeno', valid: /[a-z]/.test(password) },
    { label: 'číslici', valid: /[0-9]/.test(password) }
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== passwordConfirm) {
      setError('Hesla se neshodují.');
      return;
    }
    if (passwordChecks.some((c) => !c.valid)) {
      setError('Heslo nesplňuje všechny požadavky níže.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, email, password, website, elapsedMs: Date.now() - formLoadedAt, captchaToken, captchaAnswer, acceptTerms, ageConfirmed })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registrace se nezdařila.');

      // Bez potvrdenia e-mailu sa nový účet neprihlási → stránka „Zkontroluj svůj e-mail“.
      window.location.href = `/overit-email/odeslano?n=${encodeURIComponent(nickname.trim())}&e=${encodeURIComponent(data.email || '')}`;
    } catch (err: any) {
      setError(err.message);
      setCaptchaKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kf-auth-form">
      <h1 className="kf-auth-h">Vytvořte si účet</h1>
      <p className="kf-auth-sub">Registrace je zdarma a zabere minutu.</p>
      {!registrationsEnabled ? (
        <div className="kf-fm-msg">Registrace jsou momentálně pozastavené. <Link href="/login">Přihlaste se</Link>.</div>
      ) : (
        <form onSubmit={submit} className="kf-fm">
          <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" className="absolute left-[-9999px] w-px h-px opacity-0" aria-hidden="true" />
          <label className="kf-f">
            Přezdívka
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="např. FilmovyFanousek" autoComplete="username" required />
          </label>
          <label className="kf-f">
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vas@email.cz" autoComplete="email" required />
          </label>
          <div className="kf-fm-two">
            <label className="kf-f">
              Heslo
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
            </label>
            <label className="kf-f">
              Heslo znovu
              <input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} autoComplete="new-password" required />
            </label>
          </div>
          <div className="kf-rules">
            {passwordChecks.map((c) => (
              <span key={c.label} className={c.valid ? 'y' : ''}>{c.valid ? '✓ ' : ''}{c.label}</span>
            ))}
          </div>
          <div className="kf-captcha">
            <CaptchaField key={captchaKey} answer={captchaAnswer} onAnswerChange={setCaptchaAnswer} onTokenChange={setCaptchaToken} variant="light" />
          </div>
          <label className="kf-cb">
            <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} required />
            <span>Souhlasím s <Link href="/pravidla" target="_blank">pravidly</Link> a beru na vědomí <Link href="/zasady-ochrany-udajov" target="_blank">zásady ochrany osobních údajů</Link></span>
          </label>
          <label className="kf-cb">
            <input type="checkbox" checked={ageConfirmed} onChange={(e) => setAgeConfirmed(e.target.checked)} required />
            <span>Je mi alespoň 16 let</span>
          </label>
          {error && <div className="kf-fm-err">{error}</div>}
          <button type="submit" disabled={loading} className="kf-btn kf-fm-submit">{loading ? 'Vytvářím účet…' : 'Zaregistrovat se'}</button>
        </form>
      )}
    </div>
  );
}
