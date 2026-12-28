import TrailerArchive from '@/components/kf/TrailerArchive';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Filmové a seriálové trailery', description: 'Nové i starší filmové trailery. Vyhledejte film a přehrajte si ukázku.' };
export default async function Archive(props: { searchParams: Promise<{ q?: string; lang?: string; page?: string; type?:string; sort?: string }> }) {
  return <TrailerArchive {...props}/>;
}
