'use client';

import { Chevron, PlayIcon } from './TrailerIcons';
import Link from 'next/link';
import styles from './Trailers.module.css';
import SwipeRail from './SwipeRail';
import { useEffect, useState } from 'react';
import TrailerButton from '../article/TrailerButton';
import type { EdVideo } from './EdHome';
import s from './Magazine.module.css';

export default function LiveTrailers({ initial }: { initial: EdVideo[] }) {
  const [videos, setVideos] = useState(initial);
  const pages = Math.ceil(videos.length / 4);
  useEffect(() => {
    setVideos(initial);
    const controller = new AbortController();
    let next = Date.now() + 60000;
    let pending = false;
    const busy = () => document.hidden || document.querySelector('.kf-modal');
    async function refresh() {
      if (pending || Date.now() < next || busy()) return;
      pending = true;
      try {
        const response = await fetch('/api/trailers/latest?pages=3', { signal: controller.signal });
        if (!response.ok) return;
        const latest = await response.json();
        if (busy() || controller.signal.aborted || !Array.isArray(latest)) return;
        if (latest.length) setVideos(latest);
        next = Date.now() + 20 * 60000;
      } catch { /* Keep the last working selection while offline. */ }
      finally { pending = false; }
    }
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [initial]);

  if (!videos.length) return null;
  return (
      <section className={s.trailers}>
        <div className={s.wrap}>
          <div className={styles.bar}>
            <h2 className={s.heading}>Trailery</h2>
            <Link href="/trailery" className={styles.all}>Všechny trailery<Chevron /></Link>
          </div>
          <SwipeRail trailers count={pages}>
            {Array.from({length:pages},(_,i)=><div className={s.clips} key={i} role="group" aria-label={`Trailery ${i+1} z ${pages}`}>
            {videos.slice(i*4,i*4+4).map(v => {
              const [title, ...details] = v.title.split(' · ');
              return (
                <div key={v.youtubeId} className={s.clip}>
                  <TrailerButton youtubeId={v.youtubeId} title={v.title} className={styles.cardPlay}>
                    {v.image && <img src={v.image} alt="" loading="lazy" />}
                    <PlayIcon />
                  </TrailerButton>
                  <a href={v.href} title={v.title}>
                    {details.length > 0 && <small>{details.join(' · ')}</small>}
                    <b>{title}</b>
                  </a>
                </div>
              );
            })}
            </div>)}
          </SwipeRail>
        </div>
      </section>
  );
}
