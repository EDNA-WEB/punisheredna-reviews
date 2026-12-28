import {Czech} from '@/components/EditionBar';
import s from './edition.module.css';
export const dynamic='force-dynamic';
export default function Layout({children}:{children:React.ReactNode}){
 return <div className={s.wrap}>
 <header><div><a href="/en" className={s.logo}>Král<span>Filmu</span> <small>EN</small></a><Czech/></div>
 <nav>{Object.entries({news:'News',movies:'Movies',tv:'TV Shows',trailers:'Trailers',cinema:'In Czech cinemas','box-office':'Box office',people:'People'}).map(([k,label])=><a key={k} href={'/en/'+k}>{label}</a>)}</nav></header>
 <main>{children}</main>
 <footer>KrálFilmu · English edition　 <a href="/en">Home</a>　<Czech/>　<a href="/cookies">Cookies (CS)</a><p>Movie data from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</p></footer>
 </div>
}
