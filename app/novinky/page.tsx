import NewsArchive from '@/components/kf/NewsArchive';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Novinky' };
export default async function AllNewsPage(props: { searchParams: Promise<{ page?: string; tag?: string }> }) {
  return <NewsArchive {...props}/>;
}
