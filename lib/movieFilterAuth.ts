import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { getMobileUser } from './mobileAuth';

export async function filterViewer(req: Request): Promise<{ userId: string | null }> {
  let userId: string | null = null;
  try {
    if (req.headers.get('authorization')) {
      const u: any = await getMobileUser(req);
      if (u) {
        userId = u.id;
      }
    }
    if (!userId) {
      const session = await getServerSession(authOptions);
      const su: any = session?.user;
      if (su?.id) {
        userId = su.id;
      }
    }
  } catch {
    /* anonym */
  }
  return { userId };
}
