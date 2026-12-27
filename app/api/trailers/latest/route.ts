import { homeTrailers } from '@/lib/homeTrailers';

export async function GET() {
  return Response.json(await homeTrailers(), {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' }
  });
}
