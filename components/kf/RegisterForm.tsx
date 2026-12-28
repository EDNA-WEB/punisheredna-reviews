'use client';

import { useState } from 'react';
import Link from 'next/link';
import CaptchaField from '@/components/CaptchaField';
import { useT } from '@/components/TranslationProvider';

export default function RegisterForm({en=false}:{en?:boolean}={}) {
  const t = useT();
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
    { label: (en?"at least 8 characters":"aspoň 8 znaků"), valid: password.length >= 8 },
    { label: (en?"uppercase letter":"velké písmeno"), valid: /[A-Z]/.test(password) },
    { label: (en?"lowercase letter":"malé písmeno"), valid: /[a-z]/.test(password) },
    { label: (en?"number":"číslici"), valid: /[0-9]/.test(password) }
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== passwordConfirm) {
      setError(en?"Passwords do not match.":"Hesla se neshodují.");
      return;
    }
    if (passwordChecks.some((c) => !c.valid)) {
      setError(en?"Check the password requirements below.":"Heslo nesplňuje všechny požadavky níže.");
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
      if (!res.ok) throw new Error(data.error || (en?"Registration failed.":"Registrace se nezdařila."));

      // Bez potvrdenia e-mailu sa nový účet neprihlási → stránka „Zkontroluj svůj e-mail“.
      window.location.href = en?'/en/verify?n='+encodeURIComponent(nickname.trim()):`/overit-email/odeslano?n=${encodeURIComponent(nickname.trim())}&e=${encodeURIComponent(data.email || '')}`;
    } catch (err: any) {
      setError(err.message);
      setCaptchaKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kf-auth-form">
      <h1 className="kf-auth-h">{en?"Create an account":"Vytvořte si účet"}</h1>
      <p className="kf-auth-sub">{en?"Registration is free and takes a minute.":"Registrace je zdarma a zabere minutu."}</p>
        <form onSubmit={submit} className="kf-fm">
          <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" className="absolute left-[-9999px] w-px h-px opacity-0" aria-hidden="true" />
          <label className="kf-f">
            {en?"Username":"Přezdívka"}
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder={en?"e.g. FilmFan":"např. FilmovyFanousek"} autoComplete="username" required />
          </label>
          <label className="kf-f">
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={en?"you@example.com":"vas@email.cz"} autoComplete="email" required />
          </label>
          <div className="kf-fm-two">
            <label className="kf-f">
              {en?"Password":"Heslo"}
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
            </label>
            <label className="kf-f">
              {en?"Confirm password":"Heslo znovu"}
              <input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} autoComplete="new-password" required />
            </label>
          </div>
          <div className="kf-rules">
            {passwordChecks.map((c) => (
              <span key={c.label} className={c.valid ? 'y' : ''}>{c.valid ? '\u2713\uFE0E ' : ''}{c.label}</span>
            ))}
          </div>
          <div className="kf-captcha">
            <CaptchaField en={en} key={captchaKey} answer={captchaAnswer} onAnswerChange={setCaptchaAnswer} onTokenChange={setCaptchaToken} variant="light" />
          </div>
          <label className="kf-cb">
            <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} required />
            <span>{en?'I agree to the ':'Souhlasím s '}<Link href="/pravidla" target="_blank">{en?"rules (Czech)":"pravidly"}</Link>{en?' and acknowledge the ':' a beru na vědomí '}<Link href="/zasady-ochrany-udajov" target="_blank">{en?"privacy policy (Czech)":"zásady ochrany osobních údajů"}</Link></span>
          </label>
          <label className="kf-cb">
            <input type="checkbox" checked={ageConfirmed} onChange={(e) => setAgeConfirmed(e.target.checked)} required />
            <span>{en?"I am at least 16 years old":"Je mi alespoň 16 let"}</span>
          </label>
          {error && <div className="kf-fm-err">{error}</div>}
          <button type="submit" disabled={loading} className="kf-btn kf-fm-submit">{loading ? (en?"Creating account…":"Vytvářím účet…") : (en?"Register":"Zaregistrovat se")}</button>
        </form>
    </div>
  );
}
