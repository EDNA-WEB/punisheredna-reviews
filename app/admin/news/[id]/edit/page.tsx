import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect, notFound } from 'next/navigation';
import {editorEN} from '@/lib/englishNews';
import NewsForm from '@/components/NewsForm';
import RevisionHistory from '@/components/RevisionHistory';

export default async function EditNewsPage(props: { params: Promise<{ id: string }> }) {
  const { params } = { ...props, params: await props.params };
  const session = await getServerSession(authOptions);
  const user=session?.user as any;
  const admin=user?.role==='ADMIN';
  if (!session || !user?.id || (!admin&&!user.isEditor)) redirect('/login');

  const news = await prisma.newsPost.findUnique({ where: { id: params.id }, include: { author: { select: { name: true } } } });
  if (!news || (!admin&&(!news.isDraft||news.authorId!==user.id))) return notFound();

  const relatedMovie = news.movieId
    ? await prisma.movie.findUnique({ where: { id: news.movieId }, select: { title: true, year: true } })
    : null;
  const movieTitle = relatedMovie ? `${relatedMovie.title}${relatedMovie.year ? ` (${relatedMovie.year})` : ''}` : null;

  return (
    <div className="admin-page kf-ed-page">
      <NewsForm editorId={user.id} draftOnly={!admin} initial={{ ...news,en:await editorEN(news), publishAt: news.publishAt ? news.publishAt.toISOString() : null, movieTitle }} authorName={news.author?.name || null} />
      {admin&&<div className="kf-ed-rev">
        <RevisionHistory apiBase={`/api/news/${news.id}`} />
      </div>}
    </div>
  );
}
