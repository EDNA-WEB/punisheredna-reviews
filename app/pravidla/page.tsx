import { prisma } from '@/lib/prisma';
import { DEFAULT_RULES_TEXT } from '@/lib/rulesDefaults';
import InfoPage, { sectionsFromText } from '@/components/kf/InfoPage';

export const revalidate = 3600;
export const metadata = { title: 'Pravidla portálu' };

export default async function RulesPage() {
  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } }).catch(() => null);
  const { intro, sections } = sectionsFromText(settings?.rulesText || DEFAULT_RULES_TEXT);
  return <InfoPage doc="pravidla" title="Pravidla portálu" updated="Aktualizováno prosinec 2026" intro={intro} sections={sections} />;
}
