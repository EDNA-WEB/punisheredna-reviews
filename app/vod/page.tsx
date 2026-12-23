import Premieres from '@/components/kf/Premieres';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Streaming' };

export default async function VodPage(props: { searchParams: Promise<{ month?: string; year?: string }> }) {
  return <Premieres kind="vod" mode="month" sp={await props.searchParams} />;
}
