import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import ChatPolling from '@/components/ChatPolling';
import MailShell from '@/components/kf/MailShell';
import { loadConversations } from '@/lib/kfMessages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pošta' };

export default async function MessagesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const myId = (session.user as any).id as string;
  const list = await loadConversations(myId);
  return (
    <>
      <ChatPolling intervalMs={8000} />
      <MailShell
        list={list}
        center={<div className="kf-mail-none"><b>Vyberte konverzaci</b><p>Vyberte rozhovor ze seznamu vlevo, nebo si vyhledejte někoho a napište mu.</p></div>}
      />
    </>
  );
}
