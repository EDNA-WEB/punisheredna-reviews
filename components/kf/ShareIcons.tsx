'use client';

import { useState } from 'react';

const Ic = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

// Ikony zdieľania pri článku: Facebook, X, kopírovanie odkazu.
export default function ShareIcons({ title }: { title: string }) {
  const [ok, setOk] = useState(false);
  const url = () => window.location.origin + window.location.pathname;
  const open = (u: string) => window.open(u, '_blank', 'noopener,noreferrer,width=640,height=560');
  return (
    <div className="kf-share">
      <button type="button" aria-label="Sdílet na Facebooku" onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}>
        <Ic d={<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H6.5v3.5H9V21h3.5v-8.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" />} />
      </button>
      <button type="button" aria-label="Sdílet na X" onClick={() => open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url())}&text=${encodeURIComponent(title)}`)}>
        <Ic d={<path d="M4 4l16 16M20 4 4 20" />} />
      </button>
      <button
        type="button"
        aria-label="Zkopírovat odkaz"
        className={ok ? 'ok' : ''}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url());
            setOk(true);
            setTimeout(() => setOk(false), 1800);
          } catch {}
        }}
      >
        {ok ? <Ic d={<path d="m5 12 5 5 9-10" />} /> : <Ic d={<><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>} />}
      </button>
    </div>
  );
}
