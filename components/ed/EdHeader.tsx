import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Logo from '../Logo';
import SearchBar from '../SearchBar';
import AccountMenu from '../kf/AccountMenu';
import EdMasthead from './EdMasthead';
import { loadEdTrending } from '@/lib/edTrending';

// Serverová časť hlavičky: dátum, prihlásený používateľ, odkaz do administrácie.
export default async function EdHeader() {
  const session = await getServerSession(authOptions);
  const userId = ((session?.user as any)?.id as string | undefined) || null;
  const role = ((session?.user as any)?.role as string | undefined) || null;
  const isEditor = !!(session?.user as any)?.isEditor;
  let avatar: string | null = null;
  let unread = 0;
  if (userId) {
    const [u, n] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } }).catch(() => null),
      prisma.message.count({ where: { receiverId: userId, read: false } }).catch(() => 0)
    ]);
    avatar = u?.avatar || null;
    unread = n;
  }
  const trending = await loadEdTrending().catch(() => ({ topics: [], boxOffice: null }));
  const adminHref = role === 'ADMIN' ? '/admin' : isEditor ? '/admin/news/new' : null;
  const date = new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' });

  const account = userId ? (
    <AccountMenu userId={userId} userName={session?.user?.name || null} userAvatar={avatar} unread={unread} adminHref={adminHref} isAdmin={role === 'ADMIN'} />
  ) : (
    <Link href="/login" className="text-[color:var(--ed-ink)] hover:text-[color:var(--ed-red)]">
      Přihlásit se
    </Link>
  );

  return <EdMasthead trending={trending} adminHref={adminHref} date={date} account={account} search={<SearchBar />} logo={<Logo className="h-[34px] sm:h-[52px] w-auto !text-[#111]" />} />;
}
