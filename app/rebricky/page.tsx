import RankingArchive from '@/components/kf/RankingArchive';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Žebříčky' };
export default async function RebrickyPage(props: { searchParams: Promise<{ typ?: string; zanr?: string; obdobi?: string }> }) {
  return <RankingArchive {...props}/>;
}
