import {after} from 'next/server';
import {growSeries} from '@/lib/seriesImport';
export const maxDuration=60;
import Catalogue from '@/components/kf/Catalogue';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Seriály' };

export default async function SeriesPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  after(growSeries);
  return <Catalogue kind="Seriál" base="/serialy" sp={await props.searchParams} />;
}
