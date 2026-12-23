import { prisma } from '@/lib/prisma';
import { DEFAULT_PRIVACY_POLICY_TEXT } from '@/lib/privacyPolicyDefaults';
import InfoPage, { sectionsFromText } from '@/components/kf/InfoPage';

export const revalidate = 3600;
export const metadata = { title: 'Ochrana osobních údajů' };

export default async function PrivacyPolicyPage() {
  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } }).catch(() => null);
  const { intro, sections } = sectionsFromText(settings?.privacyPolicyText || DEFAULT_PRIVACY_POLICY_TEXT);
  return <InfoPage doc="zasady" title="Ochrana osobních údajů" updated="Aktualizováno prosinec 2026" intro={intro} sections={sections} />;
}
