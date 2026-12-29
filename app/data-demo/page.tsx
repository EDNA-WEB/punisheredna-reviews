import ArticleView from '@/components/article/ArticleView';
import sample from '@/lib/dataExample.json';
import {splitStory} from '@/lib/edition';
import {mdToHtml,readingTime} from '@/lib/markdown';
export const metadata={robots:{index:false,follow:false},title:'KrálFilmu · Data demo'};
export default async function Demo({searchParams}:{searchParams:Promise<{lang?:string}>}){
 const en=(await searchParams).lang==='en';
 const result=splitStory(JSON.stringify(sample));
 const article=en?result.en!:result.story;
 return <><nav style={{padding:16,textAlign:'center'}}><a href={en?'/data-demo':'/data-demo?lang=en'}>{en?'Česky':'English'}</a></nav>
 <ArticleView en={en} readOnly={false} kicker={en?'Data demo':'Datová ukázka'} title={article.title} perex={article.summary} minutes={readingTime(article.body)} date="2026-12-29" breadcrumb={[]} chips={[]} author={{name:'KrálFilmu · Demo',avatar:null,href:null,isCritic:false,stats:null,bio:null,follow:null}} cover={null} trailerYoutubeId={null} html={mdToHtml(article.body)} movie={null} tags={[]} likes={null} canReact={false} likeTarget={null} commentCount={null} mostRead={[]} mostReadTitle="" related={[]} sharePath={null}/></>
}
