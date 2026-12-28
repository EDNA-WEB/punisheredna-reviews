import {prisma} from '@/lib/prisma';
import {movieVisibleFilter} from '@/lib/publishedFilter';
import {notFound} from 'next/navigation';
import {Czech} from '@/components/EditionBar';
import {cache} from 'react';
import s from '../../edition.module.css';
type Props={params:Promise<{section:string;key:string}>};
async function details(id:number|null,type:string){
 const token=process.env.TMDB_READ_ACCESS_TOKEN;
 if(!id||!token)return null;
 try{
 const res=await fetch('https://api.themoviedb.org/3/'+type+'/'+id+'?language=en-US&append_to_response=videos',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(3500),next:{revalidate:86400}});
 return res.ok?await res.json():null;
 }catch{return null}
}
const load=cache(async(section:string,slug:string)=>{
 if(section==='person'){
 const p=await prisma.person.findFirst({where:{slug,approved:true},select:{tmdbId:true,name:true,photo:true,birthPlace:true}});
 if(!p)notFound();
 const d=await details(p.tmdbId,'person');
 return {title:p.name,image:p.photo,summary:d?.biography||'',info:d?.place_of_birth||p.birthPlace,cs:'/osobnost/'+slug,label:'People',video:''};
 }
 if(section!=='movie')notFound();
 const m=await prisma.movie.findFirst({where:{slug,approved:true,...movieVisibleFilter(false)},select:{tmdbId:true,title:true,originalTitle:true,contentType:true,poster:true,year:true,runtimeMinutes:true,director:true}});
 if(!m)notFound();
 const tv=m.contentType==='Seriál',d=await details(m.tmdbId,tv?'tv':'movie');
 const video=d?.videos?.results?.find((v:any)=>v.site==='YouTube'&&v.type==='Trailer'&&/^[\w-]{11}$/.test(v.key))?.key;
 return {title:d?.name||d?.title||m.originalTitle||m.title,image:d?.poster_path?'https://image.tmdb.org/t/p/w500'+d.poster_path:m.poster,summary:d?.overview||'',cs:'/movie/'+slug,label:tv?'TV Show':'Movie',video,info:[m.year,m.runtimeMinutes&&m.runtimeMinutes+' min',d?.genres?.map((g:any)=>g.name).join(', '),m.director&&'Directed by '+m.director].filter(Boolean).join(' · ')};
});
export async function generateMetadata({params}:Props){
 const {section,key}=await params;
 const p=await load(section,key),url='/en/'+section+'/'+key;
 return {title:p.title,description:p.summary.slice(0,170)||p.title,robots:!p.summary?{index:false}:undefined,alternates:{canonical:url,languages:{en:url,cs:p.cs}},openGraph:{title:p.title,url,locale:'en_US',images:p.image?[p.image]:[]}};
}
export default async function Profile({params}:Props){
 const {section,key}=await params,p=await load(section,key);
 return <div className={s.detail}><div>{p.image&&<img src={p.image} alt={p.title}/>}</div><div><small>{p.label}　/　<Czech href={p.cs}/></small><h1>{p.title}</h1><b>{p.info}</b><p>{p.summary}</p>{p.video&&<a className={s.action} href={'https://www.youtube.com/watch?v='+p.video}>▶ Watch trailer</a>}</div></div>
}
