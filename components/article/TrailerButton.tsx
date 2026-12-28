'use client';

import {usePathname} from 'next/navigation';
import { useEffect, useState } from 'react';

// Zelené tlačidlo „Přehrát trailer“ v hlavičke článku — otvorí prehrávač cez celú obrazovku.
export default function TrailerButton({ youtubeId, title, children, className }: { children?: React.ReactNode; className?: string; youtubeId: string; title: string }) {
  const en=/^\/en(?:\/|$)/.test(usePathname());
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <>
      <button type="button" aria-label={en?'Play trailer: '+title:`Přehrát trailer: ${title}`} className={className || 'kf-btn'} onClick={() => setOpen(true)}>
        {children ?? <><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" /></svg>
        {en?'Play trailer':'Přehrát trailer'}</>}
      </button>
      {open && (
        <div className="kf-modal" role="dialog" aria-label={title} onClick={() => setOpen(false)}>
          <div className="kf-modal-in" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="kf-modal-x" onClick={() => setOpen(false)} aria-label={en?'Close':'Zavřít'}>×</button>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&playsinline=1`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </>
  );
}
