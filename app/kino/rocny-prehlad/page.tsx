import { queueCinemaBackfill } from '@/lib/cinema2027';
export const maxDuration = 60;
import Premieres from '@/components/kf/Premieres';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'V kinech – roční přehled' };

export default async function KinoYearPage(props: { searchParams: Promise<{ year?: string }> }) {
  const sp = await props.searchParams;
  if (sp.year==='2027') queueCinemaBackfill();
  return <Premieres kind="kino" mode="year" sp={sp} />;
}
