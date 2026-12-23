import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { IconUser } from '@/components/Icons';
import MessageForm from '@/components/MessageForm';
import ChatMessageList from '@/components/ChatMessageList';
import ConversationConsentBanner from '@/components/ConversationConsentBanner';
import ChatHeaderActions from '@/components/ChatHeaderActions';
import ChatPolling from '@/components/ChatPolling';
import ChatTypingIndicator from '@/components/ChatTypingIndicator';
import { sortedPair } from '@/lib/conversation';
import { formatPresence, isOnline } from '@/lib/presence';
import { tryDecryptMessageBody } from '@/lib/serverCrypto';
import { VOICE_SELECT, cleanupIfAnyExpired, voiceView } from '@/lib/voiceMessages';
import { PHOTO_SELECT, photoCleanupIfAnyExpired, photoView } from '@/lib/photoMessages';
import { MESSAGE_EXTRA_SELECT, buildThreadExtras } from '@/lib/messageActions';
import MailShell, { MailCard } from '@/components/kf/MailShell';
import { loadConversations } from '@/lib/kfMessages';

export const dynamic = 'force-dynamic';

export default async function ConversationPage(props: { params: Promise<{ userId: string }> }) {
  const { params } = { ...props, params: await props.params };
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const myId = (session.user as any).id;
  await prisma.user.update({ where: { id: myId }, data: { lastActiveAt: new Date() } }).catch(() => {});

  const other = await prisma.user.findUnique({
    where: { id: params.userId },
    select: { id: true, name: true, avatar: true, lastActiveAt: true, createdAt: true, _count: { select: { ratings: true, followedBy: true } } }
  });
  if (!other) return notFound();

  const iBlockedThem = await prisma.blockedUser.findUnique({
    where: { blockerId_blockedId: { blockerId: myId, blockedId: other.id } }
  });

  await prisma.message.updateMany({
    where: { senderId: other.id, receiverId: myId, read: false },
    data: { read: true }
  });

  const myDeletion = await prisma.conversationDeletion.findUnique({
    where: { userId_otherId: { userId: myId, otherId: other.id } }
  });

  const rawMessages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: myId, receiverId: other.id },
        { senderId: other.id, receiverId: myId }
      ],
      ...(myDeletion ? { createdAt: { gt: myDeletion.deletedAt } } : {})
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true, senderId: true, receiverId: true, body: true, iv: true, image: true, imageViewedAt: true, read: true, createdAt: true, ...VOICE_SELECT, ...PHOTO_SELECT, ...MESSAGE_EXTRA_SELECT }
  });
  cleanupIfAnyExpired(rawMessages);
  photoCleanupIfAnyExpired(rawMessages);

  // Fotky platia 24 h od odoslania (potom ich zmaže upratovanie).
  // Dešifrovanie prebieha tu, na serveri — jednoducho a spoľahlivo, bez ohľadu
  // na to, aké zariadenie si používateľ práve otvoril.
  // Do prehliadača ide len to, čo treba — Cloudinary ID hlasovky nikdy nie.
  const nowMs = Date.now();
  const extras = await buildThreadExtras(rawMessages, myId);
  const messages = rawMessages.map((m) => ({
    id: m.id,
    senderId: m.senderId,
    receiverId: m.receiverId,
    ...photoView(m, nowMs),
    imageViewedAt: m.imageViewedAt,
    read: m.read,
    createdAt: m.createdAt,
    body: m.voice ? null : m.body && m.iv ? tryDecryptMessageBody(m.body, m.iv) : m.body,
    voice: voiceView(m, nowMs),
    edited: !!m.editedAt,
    forwarded: m.forwarded,
    pinned: !!m.pinnedAt,
    replyTo: extras.replyTo(m.replyToId),
    reactions: extras.reactions(m.id)
  }));

  const [userAId, userBId] = sortedPair(myId, other.id);
  const conversation = await prisma.conversation.findUnique({ where: { userAId_userBId: { userAId, userBId } } });

  const isPendingForMe = conversation?.status === 'PENDING' && conversation.initiatorId !== myId;
  const isPendingWaiting = conversation?.status === 'PENDING' && conversation.initiatorId === myId && messages.length > 0;
  const isDeclined = conversation?.status === 'DECLINED';

  let disabledReason: string | null = null;
  if (iBlockedThem) disabledReason = `Zablokoval/-a sis uživatele ${other.name}. Přes "⋮" nahoře ho/ji můžeš odblokovat.`;
  else if (isDeclined) disabledReason = `${other.name} odmítl/-a s tebou komunikovat.`;
  else if (isPendingForMe) disabledReason = 'Nejdřív rozhodni o žádosti o komunikaci výše.';
  else if (isPendingWaiting) disabledReason = 'Čekáš, až druhá strana potvrdí, že s tebou chce komunikovat.';

  const list = await loadConversations(myId);

  return (
    <>
      <ChatPolling otherId={other.id} />
      <MailShell
        list={list}
        activeId={other.id}
        card={<MailCard user={other} stats={{ ratings: other._count.ratings, fans: other._count.followedBy }} />}
        center={
          <>
            <div className="kf-mail-head">
              <Link href="/messages" className="kf-mail-back" aria-label="Zpět na konverzace"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6" /></svg></Link>
              <Link href={`/profile/${other.id}`} className="kf-mail-who">
                {other.avatar ? (
                  <img src={other.avatar} alt="" className="kf-mail-av" style={{ width: 42, height: 42 }} />
                ) : (
                  <span className="kf-mail-av ph" style={{ width: 42, height: 42 }}><IconUser className="w-4 h-4" /></span>
                )}
                <span>
                  <b>{other.name}</b>
                  <small className={isOnline(other.lastActiveAt) ? 'on' : ''}>{formatPresence(other.lastActiveAt)}</small>
                </span>
              </Link>
              <ChatHeaderActions otherId={other.id} otherName={other.name} initiallyBlocked={!!iBlockedThem} />
            </div>
            <div className="kf-mail-msgs">
              {isPendingForMe && <ConversationConsentBanner otherId={other.id} otherName={other.name} />}
              <ChatMessageList messages={messages} myId={myId} otherId={other.id} />
              <ChatTypingIndicator otherId={other.id} />
            </div>
            <div className="kf-mail-enc">Zprávy jsou šifrované</div>
            <div className="kf-mail-form"><MessageForm receiverId={other.id} disabledReason={disabledReason} /></div>
          </>
        }
      />
    </>
  );
}
