import { prisma } from '@/lib/prisma';
import { DEFAULT_COOKIES_TEXT } from '@/lib/privacyDefaults';
import InfoPage, { sectionsFromText } from '@/components/kf/InfoPage';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cookies' };

export default async function CookiesPage() {
  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } }).catch(() => null);
  const { intro, sections } = sectionsFromText(settings?.cookiesPolicyText || DEFAULT_COOKIES_TEXT);
  return <InfoPage doc="cookies" title="Zásady cookies" intro={intro} sections={sections} />;
}
