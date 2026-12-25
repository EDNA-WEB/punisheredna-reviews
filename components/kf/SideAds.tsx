'use client';

import { useEffect, useState } from 'react';
import AdBox from './AdBox';

// Reklama po stranách obsahu (160 × 600) na širokých obrazovkách.
// Na začiatku stránky začína pod hlavičkou, pri posúvaní ostáva na mieste.
export default function SideAds() {
  const [top, setTop] = useState(136);
  useEffect(() => {
    const on = () => setTop(Math.max(20, 136 - window.scrollY));
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <>
      <div className="kf-side l" style={{ top }}><AdBox w={160} h={600} slot="side-left" /></div>
      <div className="kf-side r" style={{ top }}><AdBox w={160} h={600} slot="side-right" /></div>
    </>
  );
}
