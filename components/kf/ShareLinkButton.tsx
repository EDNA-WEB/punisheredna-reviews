'use client';

import { useState } from 'react';

// „Sdílet“ — systémové sdílení, inak skopíruje odkaz.
export default function ShareLinkButton({ path, label = 'Sdílet' }: { path: string; label?: string }) {
  const [ok, setOk] = useState(false);
  async function share() {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setOk(true);
        setTimeout(() => setOk(false), 2000);
      }
    } catch {}
  }
  return (
    <button type="button" className="kf-btn gd" onClick={share}>{ok ? 'Odkaz zkopírován' : label}</button>
  );
}
