import Premieres from '@/components/kf/Premieres';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'V kinech – roční přehled' };

export default async function KinoYearPage(props: { searchParams: Promise<{ year?: string }> }) {
  return <Premieres kind="kino" mode="year" sp={await props.searchParams} />;
}
