import Catalogue from '@/components/kf/Catalogue';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Filmy' };

export default async function FilmsPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <Catalogue kind="Film" base="/filmy" sp={await props.searchParams} />;
}
