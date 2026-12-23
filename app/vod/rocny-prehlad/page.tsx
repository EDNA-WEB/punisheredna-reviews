import Premieres from '@/components/kf/Premieres';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Streaming – roční přehled' };

export default async function VodYearPage(props: { searchParams: Promise<{ year?: string }> }) {
  return <Premieres kind="vod" mode="year" sp={await props.searchParams} />;
}
