import EdHome,{type EdStory} from '@/components/ed/EdHome';
import {loadEdHome} from '@/lib/edHome';
import {editions} from '@/lib/englishNews';
import {movieVisibleFilter} from '@/lib/publishedFilter';
import {prisma} from '@/lib/prisma';
import {homeTrailers} from '@/lib/homeTrailers';
import {sharpImage} from '@/lib/imageQuality';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {isActiveMember} from '@/lib/membership';
export const metadata={title:'Movies, TV and entertainment news',description:'Browse movies, TV shows, trailers and English features from KrálFilmu.',alternates:{canonical:'/en'}};
export default async function Home(){
 const user=(await getServerSession(authOptions))?.user as any;
 const member=user?.role==='ADMIN'||await isActiveMember(user?.id);
 const visible={approved:true,...movieVisibleFilter(false)};
 const [base,news,videos,movies]=await Promise.all([
 loadEdHome(),editions('','',16,0,member),homeTrailers(12,true).catch(()=>[]),
 prisma.movie.findMany({where:{...visible,tmdbPopularity:{gt:0},photos:{some:{thumbnail:{not:''}}}},orderBy:{tmdbPopularity:'desc'},take:16,select:{slug:true,originalTitle:true,title:true,year:true,contentType:true,photos:{take:1,where:{thumbnail:{not:''}},select:{thumbnail:true}}}})]);
 const cards:EdStory[]=news.map(({en,date,cover,author})=>({href:'/en/news/'+en.slug,title:en.title,image:cover,author,comments:0,kicker:'News',date:date.toLocaleDateString('en-GB',{month:'short',day:'numeric'})}));
 const features:EdStory[]=movies.map(m=>({href:'/en/movie/'+m.slug,title:m.originalTitle||m.title,image:sharpImage(m.photos[0]?.thumbnail||'',1100)||null,comments:0,kicker:'Spotlight',date:[m.contentType==='Seriál'?'TV show':'Movie',m.year].filter(Boolean).join(' · ')}));
 const stories=[...cards,...features];
 const links=[...base.premieres,...base.top10,...(base.boxOffice?.items||[])];
 const rows=await prisma.movie.findMany({where:{...visible,slug:{in:links.map(p=>p.href.split('/')[2]).filter(Boolean)}},select:{slug:true,title:true,originalTitle:true,year:true}});
 const titles=new Map(rows.map(m=>['/movie/'+m.slug,m]));
 function local<T extends {href:string;title:string}>(item:T){
 const m=titles.get(item.href);
 return {...item,href:m?'/en'+item.href:'/en/box-office',title:m?.originalTitle||m?.title||item.title};
 }
 const premieres=base.premieres.filter(p=>titles.has(p.href)).map(p=>({...local(p),meta:null,badge:p.date?new Date(p.date).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):null}));
 const top10=base.top10.filter(p=>titles.has(p.href)).map(p=>({...local(p),meta:titles.get(p.href)?.year}));
 const boxOffice=base.boxOffice?{label:'US weekend',items:base.boxOffice.items.map(b=>({...local(b),weekend:b.weekend.replace('mil.','M').replace('mld.','B').replace('tis.','K').replace(',','.')}))}:null;
 return <EdHome en newsCount={cards.length} d={{lead:stories[0]||null,feed:stories.slice(1,27),stories:stories.slice(5,9),popular:stories.slice(9,14),videos,premieres,top10,boxOffice}}/>;
}
