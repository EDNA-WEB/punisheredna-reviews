import {latestEpisodes} from '@/lib/episodeFeed';
import {streamAlerts} from '@/lib/streamAlerts';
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
  let unread = 0, alerts=0;
  if (userId) {
    const [episodes,a, u, n] = await Promise.all([
      latestEpisodes(userId).catch(()=>[]),
      streamAlerts(userId).catch(()=>[]),
      prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } }).catch(() => null),
      prisma.message.count({ where: { receiverId: userId, read: false } }).catch(() => 0)
    ]);
    avatar = u?.avatar || null;
    unread = n; alerts=episodes.length+a.filter(row=>row.names.length).length;
  }
  const source=await loadEdTrending().catch(()=>({topics:[],boxOffice:null}));
  const titles=en?await prisma.movie.findMany({where:{approved:true,slug:{in:source.topics.map(t=>t.href.split('/')[2])}},select:{slug:true,originalTitle:true}}):[];
  const trending=en?{topics:source.topics.map(t=>({label:titles.find(m=>'/movie/'+m.slug===t.href)?.originalTitle||t.label,href:t.href.startsWith('/movie/')?'/en'+t.href:'/en/box-office'})),boxOffice:source.boxOffice?{...source.boxOffice,href:'/en/box-office',gross:source.boxOffice.gross?.replace('mil.','M').replace('mld.','B').replace('tis.','K').replace(',','.')||null}:null}:source;
  const adminHref = role === 'ADMIN' ? '/admin' : isEditor ? '/admin/news/new' : null;
  const date = new Date().toLocaleDateString(en?'en-GB':'cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' });

  const account = userId ? (
    <AccountMenu userId={userId} userName={session?.user?.name || null} userAvatar={avatar} unread={unread} alerts={alerts} adminHref={adminHref} isAdmin={role === 'ADMIN'} />
  ) : (
    <Link href={en?'/en/login':'/login'} className="text-[color:var(--ed-ink)] hover:text-[color:var(--ed-red)]">
      {en?'Sign in':'Přihlásit se'}
    </Link>
  );

  return <EdMasthead trending={trending} adminHref={adminHref} date={date} account={account} search={en?<form action="/en/movies" style={{display:'flex',gap:12}}><input autoFocus type="search" name="q" placeholder="Search movies by title" aria-label="Search movies" style={{background:'white',color:'#15151a',padding:12,borderRadius:6,width:'100%'}}/><button style={{color:'white'}}>Search</button></form>:<SearchBar />} logo={<Logo className="h-[34px] sm:h-[52px] w-auto !text-[#111]" />} />;
}
