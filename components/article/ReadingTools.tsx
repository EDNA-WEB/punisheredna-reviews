'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './Reading.module.css';

const sizeKey = 'kf:reading-size';
const sizes = [16, 18, 20, 22];

export default function ReadingTools({ comments,en=false }: { en?:boolean;comments: number | null }) {
  const [size, setSize] = useState(1);
  const [focus, setFocus] = useState(false);
  const [sections, setSections] = useState<HTMLElement[]>([]);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = document.getElementById('ap-text');
    setTarget(document.getElementById("section-nav"));
    setSections(Array.from(body?.querySelectorAll<HTMLElement>('h2,h3') || []).filter(el => el.textContent?.trim()));
    try {
      const saved = localStorage.getItem(sizeKey);
      if (saved && sizes[Number(saved)]) setSize(Number(saved));
    } catch { /* Storage is optional. */ }
  }, []);

  useEffect(() => {
    const page = bar.current?.closest('article');
    page?.style.setProperty('--reading-size', sizes[size] + 'px');
    page?.classList.toggle(styles.focus, focus);
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') setFocus(false);
    }
    if (focus) window.addEventListener('keydown', escape);
    return () => {
      page?.style.removeProperty('--reading-size');
      page?.classList.remove(styles.focus);
      window.removeEventListener('keydown', escape);
    };
  }, [size, focus]);

  function jump(el: HTMLElement) {
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'start' });
  }

  function resize(value: number) {
    setSize(value);
    try { localStorage.setItem(sizeKey, String(value)); } catch {}
  }

  return (
    <div ref={bar} className={styles.tools} role="group" aria-label={en?'Reading settings':'Nastavení čtení'}>
      <button onClick={() => resize(size - 1)} disabled={size === 0} aria-label={en?'Smaller text':'Zmenšit písmo'}>A−</button>
      <button onClick={() => resize(size + 1)} disabled={size === sizes.length - 1} aria-label={en?'Larger text':'Zvětšit písmo'}>A+</button>
      <button aria-pressed={focus} onClick={() => setFocus(!focus)}>{en?focus?'Exit reader':'Reader mode':focus ? 'Ukončit čtení' : 'Režim čtení'}</button>
      {sections.length > 0 && (
        <select aria-label={en?'Jump to section':'Přejít na část článku'} value="" onChange={e => jump(sections[Number(e.target.value)])}>
          <option value="" disabled>{en?'Contents ↓':'Obsah ↓'}</option>
          {sections.map((el, i) => <option key={i} value={i}>{el.textContent}</option>)}
        </select>
      )}
      {target && sections.length > 1 && createPortal(
        <nav aria-label={en?'Contents':'Obsah článku'}>
          <h2>{en?'In this article':'V článku'}</h2>
          {sections.map((el, i) => <button key={i} onClick={() => jump(el)}>{el.textContent}</button>)}
        </nav>, target)}
      {comments !== null && <a href="#diskuze">Diskuze ({comments})</a>}
    </div>
  );
}
