import BoxOfficeArchive from '@/components/kf/BoxOfficeArchive';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Box Office' };
export default async function BoxOfficePage(props: { searchParams: Promise<{ tab?: string }> }) {
  return <BoxOfficeArchive {...props}/>;
}
