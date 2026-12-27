import Link from 'next/link';
import InfoPage from '@/components/kf/InfoPage';
import {prisma} from '@/lib/prisma';
import {publishedNewsFilterForMember} from '@/lib/publishedFilter';

export const metadata={title:'Redakce a zdroje',description:'Autoři filmového magazínu KrálFilmu.cz, jejich články, zdroje dat a kontakt pro opravy.',alternates:{canonical:'/redakce'}};
export const dynamic='force-dynamic';
export default async function Editorial(){
 const authors=await prisma.newsPost.findMany({where:publishedNewsFilterForMember(false),distinct:['authorId'],orderBy:{createdAt:'desc'},select:{authorId:true,title:true,slug:true,author:{select:{name:true,bio:true}}}});
 return <InfoPage doc="redakce" title="Redakce a zdroje" intro={['KrálFilmu.cz je český magazín o filmech a seriálech. Najdete tu zprávy, recenze, žebříčky a rozbory návštěvnosti kin.']} sections={[
 {id:'autori',title:'Kdo píše pro KrálFilmu',body:<>{authors.map(a=><section key={a.authorId}>
 <h3><Link href={'/profile/'+a.authorId}>{a.author.name}</Link></h3>
 {a.author.bio&&<p>{a.author.bio.slice(0,320)}</p>}
 <p>Článek autora · <Link href={'/news/'+a.slug}>{a.title}</Link></p>
 </section>)}</>},
 {id:'zdroje',title:'Odkud pocházejí data',body:<>
 <p>V kalendáři českých kin využíváme <a href="https://ufd.cz/plan-premier">plán premiér Unie filmových distributorů</a>. Termíny se mohou změnit.</p>
 <p>Žebříček „V kurzu · USA“ vychází z víkendových tržeb amerických kin podle IMDb nebo Box Office Mojo. Nejde o pořadí českých kin.</p>
 <p>Část filmových údajů a fotografií pochází z <a href="https://www.themoviedb.org/">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB.</p></>},
 {id:'opravy',title:'Opravy a kontakt',body:<p>Našli jste chybný údaj nebo chybějící zdroj fotografie? Pošlete nám <Link href="/provozovatel#kontakt">zprávu redakci</Link> s adresou článku a odkazem na původní zdroj.</p>}
 ]}/>;
}
