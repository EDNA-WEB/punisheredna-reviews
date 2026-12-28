import Brand from './Brand';
import EditionBar from '../EditionBar';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ED_NAV } from './nav';

// Schválená pätička č. 1 — tmavá, logo v strede, rubriky, právne odkazy, „Developed by PunisherEDNA“.
export default function EdFooter(_props: { logo?: ReactNode;foreign?:boolean }) {
  return (
    <footer className="ed kf-foot" style={{position:"relative"}}>
      <div className="kf-foot-in">
        <div className="kf-foot-top">
          <Link href="/" aria-label="KrálFilmu.cz"><Brand tone="night" /></Link>
          <p>Novinky ze světa filmu a seriálů</p>
        </div>
        <ul className="kf-foot-nav">
          {ED_NAV.map((l) => (
            <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
          ))}
          <li><Link href="/diskusie">Diskuze</Link></li>
        </ul>
        <div className="kf-foot-bottom">
          <span>© {new Date().getFullYear()} KrálFilmu.cz · Všechna práva vyhrazena</span>
          <span className="kf-foot-legal">
            <Link href="/provozovatel">Provozovatel</Link>
            <Link href="/pravidla">Pravidla</Link>
            <Link href="/zasady-ochrany-udajov">Ochrana údajů</Link>
            <Link href="/cookies">Cookies</Link>
            <Link href="/napis-nam">Napište nám</Link>
          </span>
          <span className="kf-foot-dev">Developed by <b>PunisherEDNA</b></span>
        </div>
      </div>
      <EditionBar foreign={!!_props.foreign}/>
    </footer>
  );
}
