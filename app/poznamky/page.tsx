import { headers } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import EmptyState from '@/components/EmptyState';
import { IconNote } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function NotesPage() {
  const en = !!(await headers()).get('x-pathname')?.startsWith('/en/');
  const session = await getServerSession(authOptions);
  if (!session) redirect(en?'/en/login?callbackUrl=/en/notes':'/login');
  const viewerId = (session.user as any).id;

  const notes = await prisma.movieNote.findMany({
    where: { userId: viewerId },
    orderBy: { updatedAt: 'desc' },
    include: { movie: { select: { originalTitle: true, title: true, slug: true, poster: true, year: true } } }
  });

  return (
    <div className="pt-8">
      <h1 className="font-display font-extrabold text-3xl text-ink mb-2">{en?"Notes":"Poznámky"}</h1>
      <p className="text-muted mb-8">{en?"Only you can see your private movie notes.":"Soukromé poznámky, které sis napsal k filmům — vidíš je jen ty."}</p>

      {notes.length === 0 ? (
        <EmptyState
          icon={<IconNote className="w-5 h-5" />}
          title={en?"No notes yet":"Zatím žádné poznámky"}
          description={en?"Write your first note on a movie page.":"Pridaj si nejakú priamo na stránke filmu."}
          actionLabel={en?"Browse movies":"Prohlédnout filmy"}
          actionHref={en?'/en/movies':'/filmy'}
        />
      ) : (
        <div className="space-y-4">
          {notes.map((n) => (
            <Link
              key={n.id}
              href={`${en?'/en':''}/movie/${n.movie.slug}`}
              className="flex gap-4 border border-line rounded-xl p-4 bg-card hover:border-accent transition-colors"
            >
              <div
                className="w-14 h-20 rounded bg-surface bg-cover bg-center flex-none"
                style={n.movie.poster ? { backgroundImage: `url('${n.movie.poster}')` } : undefined}
              />
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-ink">
                  {en&&n.movie.originalTitle||n.movie.title} {n.movie.year && <span className="text-muted font-normal">· {n.movie.year}</span>}
                </div>
                <p className="text-sm text-muted mt-1.5 whitespace-pre-wrap line-clamp-3">{n.body}</p>
                <div className="text-xs text-muted mt-2">
                  {en?'Updated':'Upravené'} {new Date(n.updatedAt).toLocaleDateString(en?'en-GB':'cs-CZ')}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
