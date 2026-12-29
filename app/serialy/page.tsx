

export const maxDuration=60;
import Catalogue from '@/components/kf/Catalogue';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Seriály' };

export default async function SeriesPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {

  return <Catalogue kind="Seriál" base="/serialy" sp={await props.searchParams} />;
}
