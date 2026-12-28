import {editions} from '@/lib/englishNews';
import {mdToHtml,readingTime} from '@/lib/markdown';
import {notFound} from 'next/navigation';
import {cache} from 'react';
import {Czech} from '@/components/EditionBar';
import ReadBeacon from '@/components/article/ReadBeacon';
import s from '../../edition.module.css';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {isActiveMember} from '@/lib/membership';
type Props={params:Promise<{slug:string}>};
const load=cache(async(slug:string)=>{
 const session=await getServerSession(authOptions);
 const user=session?.user as any;
 const [n]=await editions(slug,'',1,0,user?.role==='ADMIN'||await isActiveMember(user?.id));
 if(!n)notFound();
 return n;
});
export async function generateMetadata({params}:Props){
 const {en,cs,cover}=await load((await params).slug);
 const title=en.seoTitle||en.title,description=en.description||en.summary,url='/en/news/'+en.slug;
 return {title,description,alternates:{canonical:url,languages:{en:url,cs:'/news/'+cs}},openGraph:{title,description,locale:'en_US',url,images:cover?[cover]:[]},twitter:{title,description,images:cover?[cover]:[]}};
}
export default async function Article({params}:Props){
 const {en,author,cs,id,date,cover,movie}=await load((await params).slug);
 return <article lang="en"><ReadBeacon type="news" id={id}/><small><a href="/en/news">NEWS</a>　/　<Czech href={'/news/'+cs}/></small>
 <h1>{en.title}</h1><p>{en.summary}</p>
 <small>By {author} · {date.toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'Europe/Prague'})} · {readingTime(en.body)} min read</small>
 {cover&&<img src={cover} alt={en.title}/>}
 <div id="ap-text" className={'kf-art-body kf-art4-body '+s.text} dangerouslySetInnerHTML={{__html:mdToHtml(en.body)}}/>
 {movie&&<a href={'/en/movie/'+movie}>Explore this title →</a>}</article>;
}
