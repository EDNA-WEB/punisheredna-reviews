import DiscussionArchive from '@/components/kf/DiscussionArchive';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Diskuze' };
export default async function DiskusiePage(props: { searchParams: Promise<{ razeni?: string }> }) {
  return <DiscussionArchive {...props}/>;
}
