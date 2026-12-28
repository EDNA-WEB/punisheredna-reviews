import {editions} from '@/lib/englishNews';
import {coverSet,discoverImage} from '@/lib/discovery';
import {excerpt} from '@/lib/markdown';
import {siteUrl} from '@/lib/publicSite';
import { publishedNewsFilterForMember } from '@/lib/publishedFilter';
import { prisma } from '@/lib/prisma';
import { articleJsonLd } from '@/lib/jsonLd';
import type { Metadata } from 'next';
import { mdToHtml, readingTime } from '@/lib/markdown';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import ArticleView from '@/components/article/ArticleView';
import ArticleComments from '@/components/article/ArticleComments';
import { getDictionary, getUserLanguage } from '@/lib/i18n';
import { loadArticleMovie, loadAuthorStats, loadMostRead, loadRelated, plainImg } from '@/lib/articleData';

import { headers } from 'next/headers';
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

// Zoskupí surové riadky reakcií (jeden riadok na osobu) na počty podľa
// jednotlivých emoji, na zobrazenie pri komentári.
function summarizeReactions(reactions: { emoji: string }[]): { emoji: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of reactions) counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
  return Array.from(counts.entries()).map(([emoji, count]) => ({ emoji, count }));
}

export default async function NewsDetailPage(props: { params: Promise<{ slug: string }> }) {
  const { params } = { ...props, params: await props.params };
  const session = await getServerSession(authOptions);
  const viewerId = (session?.user as any)?.id;
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const viewer = viewerId ? await prisma.user.findUnique({ where: { id: viewerId }, select: { membershipUntil: true } }) : null;
  const isMember = !!(viewer?.membershipUntil && viewer.membershipUntil > new Date());

  const news = await prisma.newsPost.findUnique({
    where: { slug: params.slug },
    include: {
      author: { select: { id: true, name: true, avatar: true, role: true, bio: true } },
      likes: true,
      comments: {
        where: { parentId: null },
        orderBy: { createdAt: 'asc' },
        include: {
          user: { select: { name: true, role: true, avatar: true, membershipUntil: true } },
          likes: true,
          reactions: true,
          replies: {
            orderBy: { createdAt: 'asc' },
            include: { user: { select: { name: true, role: true, avatar: true, membershipUntil: true } }, likes: true, reactions: true }
          }
        }
      }
    }
  });

  if (!news) return notFound();
  if (news.publishAt && news.publishAt > new Date() && !isAdmin) return notFound();
  // Koncept vidí len administrátor, redaktor a autor — nie bežní členovia.
  const canSeeDraft = isAdmin || !!(session?.user as any)?.isEditor || (!!viewerId && news.author?.id === viewerId);
  if (news.isDraft && !canSeeDraft) return notFound();


  const dict = await getDictionary(await getUserLanguage());
  const t = (k: string, f: string) => dict[k] || f;
  const kicker = t('clanok.novinka', 'Novinka');

  let linkedMovieId=news.movieId;
  if(!linkedMovieId&&news.tags.length){
    const hits=await prisma.movie.findMany({where:{approved:true,title:{in:news.tags.slice(0,12),mode:'insensitive'}},select:{id:true,title:true},take:3});
    if(hits.length===1&&hits[0].title.length>=4&&news.title.toLowerCase().includes(hits[0].title.toLowerCase()))linkedMovieId=hits[0].id;
  }
  const [{ movie, trailerYoutubeId, movieTitle }, mostRead, related, authorStats, followRow] = await Promise.all([
    loadArticleMovie(linkedMovieId, {
      viewerId,
      readOnly: false,
      img: plainImg,
      labels: {
        premiere: t('clanok.premiera', 'Premiéra'),
        director: t('clanok.rezie', 'Režie'),
        runtime: t('clanok.delka', 'Délka'),
        country: t('clanok.zeme', 'Země'),
        type: t('clanok.typ', 'Typ')
      }
    }),
    loadMostRead('news', news.id, plainImg, kicker, true),
    loadRelated('news', news.id, news.tags, plainImg, kicker, true,linkedMovieId),
    loadAuthorStats(news.author.id, { reviews: t('clanok.recenze', 'Recenze'), articles: t('clanok.clanky', 'Články') }),
    viewerId && viewerId !== news.author.id
      ? prisma.follow.findUnique({ where: { followerId_followingId: { followerId: viewerId, followingId: news.author.id } }, select: { id: true } })
      : Promise.resolve(null)
  ]);

  const commentTotal = news.comments.reduce((n, c) => n + 1 + c.replies.length, 0);
  const serializedComments = news.comments.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt?.toISOString() || c.createdAt.toISOString(),
    reactions: summarizeReactions(c.reactions),
    myReaction: c.reactions.find((r) => r.userId === viewerId)?.emoji || null,
    replies: c.replies.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt?.toISOString() || r.createdAt.toISOString(),
      reactions: summarizeReactions(r.reactions),
      myReaction: r.reactions.find((rr) => rr.userId === viewerId)?.emoji || null
    }))
  }));

  const cover = plainImg(news.coverImage, 720);

  return (
    <>
      <script
        nonce={(await headers()).get('x-nonce') ?? undefined}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: articleJsonLd({
            title: news.title,
            description: news.summary.trim()||excerpt(news.body,155),
            image: discoverImage(news.coverImage)||null,
            authorUrl:siteUrl+'/profile/'+news.author.id,
            url: `${siteUrl}/news/${news.slug}`,
            authorName: news.author.name,
            publishedAt: news.publishAt || news.createdAt,
            tags: news.tags
          })
        }}
      />
      <ArticleView
        readTarget={{type:'news',id:news.id}}
        readOnly={false}
        kicker={kicker}
        breadcrumb={[
          { label: t('clanok.domu', 'Domů'), href: '/' },
          { label: t('nav.novinky', 'Novinky'), href: '/novinky' },
          ...(news.tags[0] ? [{ label: news.tags[0], href: `/novinky?tag=${encodeURIComponent(news.tags[0])}` }] : [])
        ]}
        chips={movieTitle ? [movieTitle] : []}
        title={news.title}
        perex={news.summary || null}
        minutes={readingTime(news.body)}
        date={(news.publishAt || news.createdAt).toISOString()}
        author={{
          name: news.author.name,
          avatar: news.author.avatar,
          href: `/profile/${news.author.id}`,
          isCritic: news.author.role === 'ADMIN',
          stats: authorStats,
          bio: news.author.bio || null,
          follow: viewerId && viewerId !== news.author.id ? { targetId: news.author.id, initialFollowing: !!followRow } : null
        }}
        cover={cover}
        coverSrcSet={coverSet(news.coverImage)}
        coverSource={news.coverImage?.startsWith('https://image.tmdb.org/')?'TMDB':undefined}
        trailerYoutubeId={trailerYoutubeId}
        html={mdToHtml(news.body)}
        movie={movie}
        tags={news.tags.map((tag) => ({ label: tag, href: `/novinky?tag=${encodeURIComponent(tag)}` }))}
        likes={{
          myValue: news.likes.find((l) => l.userId === viewerId)?.value || 0,
          likeCount: news.likes.filter((l) => l.value === 1).length,
          dislikeCount: news.likes.filter((l) => l.value === -1).length
        }}
        canReact={!!viewerId && news.author.id !== viewerId}
        likeTarget={{ newsId: news.id }}
        commentCount={commentTotal}
        comments={
          <ArticleComments
            comments={serializedComments}
            total={commentTotal}
            target={{ newsId: news.id }}
            viewerId={viewerId}
            isAdmin={isAdmin}
            isMember={isMember}
            articleAuthorId={news.author.id}
          />
        }
        mostRead={mostRead}
        mostReadTitle={t('clanok.nejctenejsi', 'Nejčtenější')}
        related={related}
        sharePath={`/news/${news.slug}`}
        notice={
          news.isDraft ? (
            <div className="kf-notice">Rozepsané — tento článek ještě není publikovaný</div>
          ) : null
        }
      />
    </>
  );
}
