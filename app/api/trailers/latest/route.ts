import { homeTrailers } from '@/lib/homeTrailers';

export async function GET(request:Request) {
  return Response.json(await homeTrailers(new URL(request.url).searchParams.get('pages')==='3'?12:4,new URL(request.url).searchParams.get('lang')==='en'), {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' }
  });
}
