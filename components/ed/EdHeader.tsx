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
export default async function EdHeader({en=false}:{en?:boolean}={}) {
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
  const trending = en?{topics:(await prisma.movie.findMany({where:{approved:true,createdAt:{lt:new Date(Date.now()-7200000)},tmdbPopularity:{gt:0}},orderBy:{tmdbPopularity:'desc'},take:6,select:{originalTitle:true,title:true,slug:true}})).map(m=>({href:'/en/movie/'+m.slug,label:m.originalTitle||m.title})),boxOffice:null}:await loadEdTrending().catch(() => ({ topics: [], boxOffice: null }));
  const adminHref = role === 'ADMIN' ? '/admin' : isEditor ? '/admin/news/new' : null;
  const date = new Date().toLocaleDateString(en?'en-GB':'cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' });

  const account = userId ? (
    <AccountMenu userId={userId} userName={session?.user?.name || null} userAvatar={avatar} unread={unread} adminHref={adminHref} isAdmin={role === 'ADMIN'} />
  ) : (
    <Link href="/login" className="text-[color:var(--ed-ink)] hover:text-[color:var(--ed-red)]">
      {en?'Sign in':'Přihlásit se'}
    </Link>
  );

  return <EdMasthead trending={trending} adminHref={adminHref} date={date} account={account} search={en?<form action="/en/movies" style={{display:'flex',gap:12}}><input autoFocus type="search" name="q" placeholder="Search movies by title" aria-label="Search movies" style={{background:'white',color:'#15151a',padding:12,borderRadius:6,width:'100%'}}/><button style={{color:'white'}}>Search</button></form>:<SearchBar />} logo={<Logo className="h-[34px] sm:h-[52px] w-auto !text-[#111]" />} />;
}
