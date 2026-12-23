import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Logo from '../Logo';
import SearchBar from '../SearchBar';
import AvatarMenu from '../AvatarMenu';
import EdMasthead from './EdMasthead';
import { loadEdTrending } from '@/lib/edTrending';

// Serverová časť hlavičky: dátum, prihlásený používateľ, odkaz do administrácie.
export default async function EdHeader() {
  const session = await getServerSession(authOptions);
  const userId = ((session?.user as any)?.id as string | undefined) || null;
  const role = ((session?.user as any)?.role as string | undefined) || null;
  const isEditor = !!(session?.user as any)?.isEditor;
  let avatar: string | null = null;
  if (userId) {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } }).catch(() => null);
    avatar = u?.avatar || null;
  }
  const trending = await loadEdTrending().catch(() => ({ topics: [], boxOffice: null }));
  const adminHref = role === 'ADMIN' ? '/admin' : isEditor ? '/admin/news/new' : null;
  const date = new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' });

  const account = userId ? (
    <span className="flex items-center gap-4">
      {adminHref && (
        <Link href={adminHref} className="text-[color:var(--ed-red)] hover:underline">
          Administrace
        </Link>
      )}
      <span className="normal-case tracking-normal">
        <AvatarMenu userId={userId} userName={session?.user?.name || null} userAvatar={avatar} />
      </span>
    </span>
  ) : (
    <Link href="/login" className="text-[color:var(--ed-ink)] hover:text-[color:var(--ed-red)]">
      Přihlásit se
    </Link>
  );

  return <EdMasthead trending={trending} adminHref={adminHref} date={date} account={account} search={<SearchBar />} logo={<Logo className="h-[34px] sm:h-[52px] w-auto !text-[#111]" />} />;
}
