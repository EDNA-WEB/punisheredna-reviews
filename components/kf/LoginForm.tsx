'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useT } from '@/components/TranslationProvider';
import { IconLock } from '@/components/Icons';
import QrLoginPanel from '@/components/QrLoginPanel';
import TwoFactorLoginStep from '@/components/TwoFactorLoginStep';

import { safeLocalPath } from '@/lib/safeRedirect';
export default function LoginForm({en=false}:{en?:boolean}={}) {
  const translate=useT();
  const messages:Record<string,string>={'auth.chyba_zablokovany':'Account disabled.','auth.chyba_zamknuty':'Account temporarily locked.','auth.chyba_nespravne_udaje':'Incorrect username or password.','auth.email_neovereny':'Please confirm your email address.','auth.email_znova_odoslany':'Verification email sent.','auth.odosielam_email':'Sending…','auth.poslat_znova':'Resend email','2fa.chyba_kod':'Invalid verification code.'};
  const t=(key:string,fallback?:string)=>en&&messages[key]?messages[key]:translate(key,fallback);
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams?.get('callbackUrl');
  // Bezpečnostná poistka: "callbackUrl" je hodnota z adresy, čo si vie ktokoľvek
  // sám zostaviť — povolíme presmerovanie len na cestu v RÁMCI tohto webu
  // (začína "/"), nikdy na cudziu doménu (napr. "https://podvodny-web.sk").
  const callbackUrl = safeLocalPath(rawCallbackUrl);
  const wasRedirectedHere = !!callbackUrl;
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [twoFactorStep, setTwoFactorStep] = useState(false);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResent(false);
    const res = await signIn('credentials', { redirect: false, nickname, password, rememberMe: rememberMe ? 'true' : 'false' });
    setLoading(false);
    if (res?.error === 'BANNED') {
      setError(t('auth.chyba_zablokovany'));
      return;
    }
    if (res?.error === 'LOCKED') {
      setError(t('auth.chyba_zamknuty'));
      return;
    }
    if (res?.error === 'UNVERIFIED') {
      setError('UNVERIFIED');
      return;
    }
    if (res?.error === 'TWO_FACTOR_REQUIRED') {
      setTwoFactorStep(true);
      return;
    }
    if (res?.error) {
      setError(t('auth.chyba_nespravne_udaje'));
      return;
    }
    window.location.href = callbackUrl || (en?'/en':'/');
  }

  // Druhý krok: to isté prihlásenie znova, tentoraz aj s kódom.
  async function submitTwoFactor(code: string): Promise<string | null> {
    const res = await signIn('credentials', { redirect: false, nickname, password, otp: code, rememberMe: rememberMe ? 'true' : 'false' });
    if (!res?.error) {
      window.location.href = callbackUrl || (en?'/en':'/');
      return null;
    }
    if (res.error === 'LOCKED') return t('auth.chyba_zamknuty');
    if (res.error === 'BANNED') return t('auth.chyba_zablokovany');
    if (res.error === 'TWO_FACTOR_INVALID') return t('2fa.chyba_kod', 'Kód nesedí. Zkus aktuální kód z aplikace.');
    if (res.error === 'UNVERIFIED') return t('auth.email_neovereny');
    return t('auth.chyba_nespravne_udaje');
  }

  async function resendVerification() {
    setResending(true);
    try {
      await fetch('/api/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname })
      });
      setResent(true);
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="kf-auth-form">
      {wasRedirectedHere && (
        <div className="kf-auth-info">
          <IconLock className="w-5 h-5 flex-none" />
          <span>
            {en?<>Sign in or <Link href="/en/register">create a free account</Link>.</>:<>Pro tuto akci se přihlaste, nebo si <Link href="/register">vytvořte účet</Link> — je to rychlé a zdarma.</>}
          </span>
        </div>
      )}
      {twoFactorStep ? (
        <TwoFactorLoginStep en={en}
          onSubmit={submitTwoFactor}
          onBack={() => {
            setTwoFactorStep(false);
            setPassword('');
          }}
        />
      ) : (
        <>
          <h1 className="kf-auth-h">{en?"Welcome back":"Vítejte zpět"}</h1>
          <form onSubmit={submit} className="kf-fm">
            <label className="kf-f">
              {en?"Username":"Název účtu"}
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder={en?"e.g. film_fan":"např. filmovy_fanda"} autoComplete="username" required />
            </label>
            <label className="kf-f">
              {en?"Password":"Heslo"}
              <span className="kf-pw">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                <button type="button" onClick={() => setShowPassword((v) => !v)} tabIndex={-1}>{showPassword ? (en?"Hide":"Skrýt") : (en?"Show":"Zobrazit")}</button>
              </span>
            </label>
            <div className="kf-fm-row">
              <label className="kf-cb">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                {en?"Remember me":"Zapamatovat si mě"}
              </label>
              <Link href={en?'/en/reset':'/obnoveni-hesla'}>{en?"Forgot your password?":"Zapomenuté heslo?"}</Link>
            </div>
            {error === 'UNVERIFIED' ? (
              <div className="kf-fm-msg">
                <p>{t('auth.email_neovereny')}</p>
                {resent ? (
                  <b>{t('auth.email_znova_odoslany')}</b>
                ) : (
                  <button type="button" onClick={resendVerification} disabled={resending}>
                    {resending ? t('auth.odosielam_email') : t('auth.poslat_znova')}
                  </button>
                )}
              </div>
            ) : (
              error && <div className="kf-fm-err">{error}</div>
            )}
            <button type="submit" disabled={loading} className="kf-btn kf-fm-submit">
              {loading ? (en?"Signing in…":"Přihlašuji…") : (en?"Sign in":"Přihlásit se")}
            </button>
          </form>
          <div className="kf-or">{en?"or":"nebo"}</div>
          <div className="kf-qr">
            <div className="kf-qr-i"><QrLoginPanel en={en} /></div>
            <div>
              <b>{en?"Sign in with a QR code":"Přihlášení QR kódem"}</b>
              <p>{en?"Scan the code with a phone where you are signed in, then confirm on your phone.":"Naskenujte kód telefonem, kde už jste přihlášeni, a potvrďte to tam. Bez hesla."}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
