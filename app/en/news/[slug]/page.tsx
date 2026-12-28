import {editions} from '@/lib/englishNews';
import {mdToHtml,readingTime} from '@/lib/markdown';
import {notFound} from 'next/navigation';
import {cache} from 'react';
import {Czech} from '@/components/EditionBar';
import ArticleView from '@/components/article/ArticleView';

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
 const related=(await editions('','',10)).filter(n=>n.id!==id).map(n=>({key:n.id,title:n.en.title,href:'/en/news/'+n.en.slug,label:'News',image:n.cover}));
 return <ArticleView en readOnly={false} kicker="News" breadcrumb={[{label:'Home',href:'/en'},{label:'News',href:'/en/news'}]} chips={[]} title={en.title} perex={en.summary}
 minutes={readingTime(en.body)} date={date.toISOString()} author={{name:author,avatar:null,href:null,isCritic:false,stats:null,bio:null,follow:null}}
 cover={cover} trailerYoutubeId={null} html={mdToHtml(en.body)} movie={null} tags={movie?[{label:'Explore this title',href:'/en/movie/'+movie}]:[]}
 likes={null} canReact={false} likeTarget={null} commentCount={null} mostRead={related.slice(4)} mostReadTitle="Latest stories" related={related.slice(0,4)}
 sharePath={'/en/news/'+en.slug} readTarget={{type:'news',id}} footer={<div className="kf-w"><Czech href={'/news/'+cs}/></div>}/>;
}
