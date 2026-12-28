import Brand from './Brand';
import EditionBar from '../EditionBar';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ED_NAV,EN_NAV } from './nav';

// Schválená pätička č. 1 — tmavá, logo v strede, rubriky, právne odkazy, „Developed by PunisherEDNA“.
export default function EdFooter(_props: { logo?: ReactNode;foreign?:boolean;en?:boolean }) {
  const en=_props.en;
  return (
    <footer className="ed kf-foot" style={{position:"relative"}}>
      <div className="kf-foot-in">
        <div className="kf-foot-top">
          <Link href={en?'/en':'/'} aria-label="KrálFilmu.cz"><Brand tone="night" /></Link>
          <p>{en?'Movie and TV news':'Novinky ze světa filmu a seriálů'}</p>
        </div>
        <ul className="kf-foot-nav">
          {(en?EN_NAV:ED_NAV).map((l) => (
            <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
          ))}
          {en?<li><Link href="/en/discussions">Discussions</Link></li>:<li><Link href="/diskusie">Diskuze</Link></li>}
        </ul>
        {en&&<p style={{fontSize:12,color:'#abb0bc',textAlign:'center'}}>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>}
        <div className="kf-foot-bottom">
          <span>© {new Date().getFullYear()} KrálFilmu.cz · {en?'All rights reserved':'Všechna práva vyhrazena'}</span>
          <span className="kf-foot-legal">
            <Link href={en?'/en/contact':'/provozovatel'}>{en?'Publisher':'Provozovatel'}</Link>
            <Link href="/pravidla">{en?'Rules (CS)':'Pravidla'}</Link>
            <Link href="/zasady-ochrany-udajov">{en?'Privacy (CS)':'Ochrana údajů'}</Link>
            <Link href="/cookies">{en?'Cookies (CS)':'Cookies'}</Link>
            <Link href={en?'/en/contact#contact':'/napis-nam'}>{en?'Contact':'Napište nám'}</Link>
          </span>
          <span className="kf-foot-dev">Developed by <b>PunisherEDNA</b></span>
        </div>
      </div>
      <EditionBar foreign={!!_props.foreign}/>
    </footer>
  );
}
