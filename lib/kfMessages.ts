import { prisma } from '@/lib/prisma';
import { tryDecryptMessageBody } from '@/lib/serverCrypto';
import { voicePreview } from '@/lib/voiceMessages';

export type MailConv = { user: { id: string; name: string; avatar: string | null }; lastText: string; lastAt: Date; unread: number; lastMine: boolean; state: 'ok' | 'declined' | 'waiting' | 'request' };

// Zoznam konverzácií prihláseného (Pošta) — spoločný pre /messages aj /messages/[id].
export async function loadConversations(myId: string): Promise<MailConv[]> {
  const myDeletions = await prisma.conversationDeletion.findMany({ where: { userId: myId } });
  const deletionByOtherId = new Map(myDeletions.map((d) => [d.otherId, d.deletedAt]));

  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: myId }, { receiverId: myId }] },
    orderBy: { createdAt: 'desc' },
    include: {
      sender: { select: { id: true, name: true, avatar: true } },
      receiver: { select: { id: true, name: true, avatar: true } }
    }
  });

  const conversationRows = await prisma.conversation.findMany({
    where: { OR: [{ userAId: myId }, { userBId: myId }] }
  });
  const statusByOtherId = new Map<string, { status: string; initiatorId: string }>();
  for (const c of conversationRows) {
    const otherId = c.userAId === myId ? c.userBId : c.userAId;
    statusByOtherId.set(otherId, { status: c.status, initiatorId: c.initiatorId });
  }

  const conversations = new Map<string, { user: any; lastText: string; lastAt: Date; unread: number; lastMine: boolean }>();
  for (const m of messages) {
    const other = m.senderId === myId ? m.receiver : m.sender;
    const myDeletedAt = deletionByOtherId.get(other.id);
    if (myDeletedAt && m.createdAt <= myDeletedAt) continue; // ja som si túto konverzáciu vymazal(a) po tento bod

    if (!conversations.has(other.id)) {
      const lastText = m.voice ? voicePreview(null) : m.image ? 'Fotka' : m.body && m.iv ? tryDecryptMessageBody(m.body, m.iv) : m.body || '';
      conversations.set(other.id, {
        user: other,
        lastText,
        lastAt: m.createdAt,
        unread: 0,
        lastMine: m.senderId === myId
      });
    }
    if (m.receiverId === myId && !m.read) {
      conversations.get(other.id)!.unread += 1;
    }
  }

  const list = Array.from(conversations.values());
  return list.map((c) => {
    const st = statusByOtherId.get(c.user.id);
    const state: MailConv['state'] = st?.status === 'DECLINED' ? 'declined' : st?.status === 'PENDING' ? (st.initiatorId === myId ? 'waiting' : 'request') : 'ok';
    return { ...c, state };
  });
}
