import Premieres from '@/components/kf/Premieres';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'V kinech' };

export default async function KinoPage(props: { searchParams: Promise<{ month?: string; year?: string }> }) {
  return <Premieres kind="kino" mode="month" sp={await props.searchParams} />;
}
