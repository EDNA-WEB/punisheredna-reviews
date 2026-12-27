import Premieres from '@/components/kf/Premieres';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'V kinech' };

export default async function KinoPage(props: { searchParams: Promise<{ month?: string; year?: string }> }) {
  const sp = await props.searchParams;
  return <Premieres kind="kino" mode={sp.year && !sp.month ? 'year' : 'month'} sp={sp} />;
}
