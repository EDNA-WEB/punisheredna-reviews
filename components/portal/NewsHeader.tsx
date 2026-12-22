import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Logo from '../Logo';
import NewsHeaderNav from './NewsHeaderNav';

// Hlavička KrálFilmu.cz: čierny pruh s logom, hľadaním a účtom
// a pod ním druhý čierny pruh s rubrikami oddelenými bodkami.
export default async function NewsHeader() {
  const session = await getServerSession(authOptions);
  const userId = ((session?.user as any)?.id as string | undefined) || null;
  const role = ((session?.user as any)?.role as string | undefined) || null;
  const isEditor = !!(session?.user as any)?.isEditor;
  let avatar: string | null = null;
  if (userId) {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } }).catch(() => null);
    avatar = u?.avatar || null;
  }
  const user = userId ? { id: userId, name: session?.user?.name || null, avatar } : null;
  const adminHref = role === 'ADMIN' ? '/admin' : isEditor ? '/admin/news/new' : null;

  return (
    <header className="kr kr-black sticky top-0 z-40">
      <NewsHeaderNav logo={<Logo className="h-[26px] sm:h-[30px] w-auto !text-white" />} user={user} adminHref={adminHref} />
    </header>
  );
}
