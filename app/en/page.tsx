import EdHome from '@/components/ed/EdHome';
import {loadEdHome} from '@/lib/edHome';
import {publishedEditions,publicEnglishIds} from '@/lib/publishedEditions';
import {localizeStories} from '@/lib/editionCards';
import {prisma} from '@/lib/prisma';
import {englishGenre} from '@/lib/englishLabels';
export const metadata={title:'Movies, TV and entertainment news',description:'Browse movies, TV shows, trailers and English features from KrálFilmu.',alternates:{canonical:'/en'}};
export default async function Home(){
 const base=await loadEdHome(await publicEnglishIds());
 const stories=[...(base.lead?[base.lead]:[]),...base.feed,...base.stories,...base.popular,...(base.popularDay||[]),...(base.popularMonth||[])];
 const links=[...base.premieres,...base.top10,...base.videos,...(base.boxOffice?.items||[])];
 const [cards,rows]=await Promise.all([
   publishedEditions(stories.map(s=>s.href.slice('/news/'.length))),
   prisma.movie.findMany({where:{approved:true,slug:{in:links.map(p=>p.href.split('/')[2]).filter(Boolean)}},select:{slug:true,title:true,originalTitle:true,year:true,contentType:true}})
 ]);
 const titles=new Map(rows.map(m=>['/movie/'+m.slug,m]));
 function local<T extends {href:string;title:string}>(item:T){
 const href=item.href.split('/sezona/')[0],m=titles.get(href);
 return {...item,href:href.startsWith('/movie/')?'/en'+item.href.replace('/sezona/','/season/'):'/en/box-office',title:m?.originalTitle||m?.title||item.title};
 }
 const premieres=base.premieres.map(p=>({...local(p),meta:p.meta?englishGenre(p.meta):null,badge:p.date?new Date(p.date).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/Prague'}):null}));
 const top10=base.top10.map(p=>{const m=titles.get(p.href);return {...local(p),meta:m?[m.year,m.contentType==='Seriál'?'TV show':'Movie'].filter(Boolean).join(' · '):null}});
 const videos=base.videos.map(local);
 const boxOffice=base.boxOffice?{label:'US weekend',items:base.boxOffice.items.map(b=>({...local(b),weekend:b.weekend.replace('mil.','M').replace('mld.','B').replace('tis.','K').replace(',','.')}))}:null;
 return <EdHome en d={{...localizeStories(base,cards),videos,premieres,top10,boxOffice}}/>;
}
