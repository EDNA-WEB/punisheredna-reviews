import {editions} from '@/lib/englishNews';
import {notFound} from 'next/navigation';
import {cache} from 'react';
import NewsDetail from '@/components/article/NewsDetail';
type Props={params:Promise<{slug:string}>};
const load=cache(async(slug:string)=>{
 const [n]=await editions(slug,'',1);
 if(!n)notFound();
 return n;
});
export async function generateMetadata({params}:Props){
 const {en,cs,cover}=await load((await params).slug);
 const title=en.seoTitle||en.title,description=en.description||en.summary,url='/en/news/'+en.slug;
 return {title,description,alternates:{canonical:url,languages:{en:url,cs:'/news/'+cs}},openGraph:{title,description,locale:'en_US',url,images:cover?[cover]:[]},twitter:{title,description,images:cover?[cover]:[]}};
}
export default async function Article({params}:Props){
 const {en,cs,id}=await load((await params).slug);
 return <NewsDetail slug={cs} en={en} expectedId={id}/>;
}
