import type {English} from '@/lib/edition';
import {publishedEditions,publicEnglishIds} from '@/lib/publishedEditions';
import {englishInterface} from '@/lib/englishInterface';
import type {ArticleCard} from './ArticleView';
import {coverSet,discoverImage} from '@/lib/discovery';
import {excerpt} from '@/lib/markdown';
import {siteUrl} from '@/lib/publicSite';
import { prisma } from '@/lib/prisma';
import { articleJsonLd } from '@/lib/jsonLd';
import { mdToHtml, readingTime } from '@/lib/markdown';
import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import ArticleView from '@/components/article/ArticleView';
import ArticleComments from '@/components/article/ArticleComments';
import { getDictionary, getUserLanguage } from '@/lib/i18n';
import { loadArticleMovie, loadAuthorStats, loadMostRead, loadRelated, plainImg } from '@/lib/articleData';

import { headers } from 'next/headers';
function summarizeReactions(reactions: { emoji: string }[]): { emoji: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of reactions) counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
  return Array.from(counts.entries()).map(([emoji, count]) => ({ emoji, count }));
}

export default async function NewsDetail({slug,en,expectedId}:{slug:string;en?:English;expectedId?:string}){
  const session = await getServerSession(authOptions);
  const viewerId = (session?.user as any)?.id;
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const viewer = viewerId ? await prisma.user.findUnique({ where: { id: viewerId }, select: { membershipUntil: true } }) : null;
  const isMember = !!(viewer?.membershipUntil && viewer.membershipUntil > new Date());

  const original = await prisma.newsPost.findUnique({
    where: { slug },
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

  if(!original)return notFound();
  if(en&&(original.id!==expectedId||original.isDraft||(original.publishAt&&original.publishAt>new Date())))return notFound();
  const news=en?{...original,title:en.title,summary:en.summary,body:en.body}:original;
  if (news.publishAt && news.publishAt > new Date() && !isAdmin) return notFound();
  // Koncept vidí len administrátor, redaktor a autor — nie bežní členovia.
  const canSeeDraft = isAdmin || !!(session?.user as any)?.isEditor || (!!viewerId && news.author?.id === viewerId);
  if (news.isDraft && !canSeeDraft) return notFound();


  const dict:Record<string,string>=en?englishInterface:await getDictionary(await getUserLanguage());
  const t = (k: string, f: string) => dict[k] || f;
  const kicker = t('clanok.novinka', 'Novinka');

  let linkedMovieId=news.movieId;
  if(!linkedMovieId&&news.tags.length){
    const hits=await prisma.movie.findMany({where:{approved:true,title:{in:news.tags.slice(0,12),mode:'insensitive'}},select:{id:true,title:true},take:3});
    if(hits.length===1&&hits[0].title.length>=4&&original.title.toLowerCase().includes(hits[0].title.toLowerCase()))linkedMovieId=hits[0].id;
  }
  const englishIds=en?await publicEnglishIds():undefined;
  const [{ movie, trailerYoutubeId, movieTitle }, mostRead, related, authorStats, followRow] = await Promise.all([
    loadArticleMovie(linkedMovieId, {
      en:!!en,viewerId,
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
    loadMostRead('news', news.id, plainImg, kicker, true,englishIds),
    loadRelated('news', news.id, news.tags, plainImg, kicker, true,linkedMovieId,englishIds),
    loadAuthorStats(news.author.id, { reviews: t('clanok.recenze', 'Recenze'), articles: t('clanok.clanky', 'Články') }),
    viewerId && viewerId !== news.author.id
      ? prisma.follow.findUnique({ where: { followerId_followingId: { followerId: viewerId, followingId: news.author.id } }, select: { id: true } })
      : Promise.resolve(null)
  ]);

  const path=en?'/en/news/'+en.slug:'/news/'+news.slug;
  const links=[...mostRead,...related].map(c=>c.href?.split('/')[2]||'');
  const translations=new Map((en?await publishedEditions(links):[]).map(c=>['/news/'+c.cs,c]));
  function card(c:ArticleCard){
    if(!en)return c;
    const translation=translations.get(c.href||'');
    return translation?{...c,href:'/en/news/'+translation.slug,title:translation.title}:{...c,title:c.title+' (CS)',label:'Czech edition'};
  }
  const html=mdToHtml(news.body);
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
            url: siteUrl+path,language:en?'en':'cs-CZ',
            authorName: news.author.name,
            publishedAt: news.publishAt || news.createdAt,
            tags: news.tags
          })
        }}
      />
      <ArticleView en={!!en}
        readTarget={{type:'news',id:news.id}}
        readOnly={false}
        kicker={kicker}
        breadcrumb={[
          { label: t('clanok.domu', 'Domů'), href: en?'/en':'/' },
          { label: t('nav.novinky', 'Novinky'), href: en?'/en/news':'/novinky' },
          ...(news.tags[0] ? [{ label: news.tags[0], href: `${en?'/en/news':'/novinky'}?tag=${encodeURIComponent(news.tags[0])}` }] : [])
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
        html={en?html.replace(/href="\/movie\/([a-z0-9-]+)"/gi,'href="/en/movie/$1"').replace(/href="\/osobnost\/([a-z0-9-]+)"/gi,'href="/en/person/$1"'):html}
        movie={movie}
        tags={news.tags.map((tag) => ({ label: tag, href: `${en?'/en/news':'/novinky'}?tag=${encodeURIComponent(tag)}` }))}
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
        mostRead={mostRead.filter(c=>!en||translations.has(c.href||"")).map(card)}
        mostReadTitle={t('clanok.nejctenejsi', 'Nejčtenější')}
        related={related.filter(c=>!en||translations.has(c.href||"")).map(card)}
        sharePath={path}
        notice={
          news.isDraft ? (
            <div className="kf-notice">Rozepsané — tento článek ještě není publikovaný</div>
          ) : null
        }
      />
    </>
  );
}
