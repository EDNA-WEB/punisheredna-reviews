import NewsDetail from '@/components/article/NewsDetail';
import {editions} from '@/lib/englishNews';
import {coverSet,discoverImage} from '@/lib/discovery';
import {excerpt} from '@/lib/markdown';
import {siteUrl} from '@/lib/publicSite';
import { publishedNewsFilterForMember } from '@/lib/publishedFilter';
import { prisma } from '@/lib/prisma';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { params } = { ...props, params: await props.params };
  // Nadpis a popis konceptu či naplánovanej novinky sa nesmú dostať do metadát (náhľady na sociálnych sieťach).
  const news = await prisma.newsPost.findFirst({
    where: { slug: params.slug, ...publishedNewsFilterForMember(true) },
    select: { id:true,title: true, summary: true, coverImage: true, body:true, author:{select:{name:true,id:true}},createdAt:true,publishAt:true,tags:true }
  });
  if (!news) return {robots:{index:false}};
  const [translation]=await editions('',news.id,1).catch(()=>[]);
  const image=discoverImage(news.coverImage);
  const description=news.summary.trim()||excerpt(news.body,155);
  const authorUrl=siteUrl+'/profile/'+news.author.id;
  return {
    title: news.title,
    description,
    authors:[{name:news.author.name,url:authorUrl}],
    twitter:{card:'summary_large_image',title:news.title,description,images:image?[image]:[]},
    alternates:{languages:translation?{cs:'/news/'+params.slug,en:'/en/news/'+translation.en.slug}:undefined,canonical:'/news/'+encodeURIComponent(params.slug)},
    openGraph: {url:'/news/'+encodeURIComponent(params.slug), title: news.title, description, publishedTime:(news.publishAt||news.createdAt).toISOString(),authors:[authorUrl],tags:news.tags,locale:'cs_CZ',siteName:'KrálFilmu.cz', images: image ? [{ url: image }] : undefined, type: 'article' }
  };
}

export default async function NewsDetailPage({params}:{params:Promise<{slug:string}>}){
 return <NewsDetail slug={(await params).slug}/>;
}
