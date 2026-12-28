import { languageRank } from './studioTrailers';
import { prisma } from './prisma';
import { youtubeVideoId } from './markdown';
import { sharpImage } from './imageQuality';
import type { EdVideo } from '@/components/ed/EdHome';

export async function homeTrailers(limit:4|12=4,en=false): Promise<EdVideo[]> {
  const rows = await prisma.movieVideo.findMany({
    where: { category: 'trailer', featuredOnHome: true, episodeId: null,
      movie: { approved: true,...(en?{createdAt:{lte:new Date(Date.now()-7200000)}}:{}) }, OR: [
        {movie:{contentType:'Film'}, seasonId:null},
        {movie:{contentType:'Seriál'}, id:{startsWith:'tmdb-tv-'}}
      ] },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 60,
    select: { season:{select:{number:true}}, createdAt: true, movieId: true, url: true, title: true, previewImage: true,
      movie: { select: { slug: true, title: true,originalTitle:true } } }
  });
  const result: EdVideo[] = [];
  const movies = new Set<string>();
  rows.sort((a,b) => +b.createdAt - +a.createdAt || languageRank(b.title) - languageRank(a.title));
  for (const row of rows) {
    const youtubeId = youtubeVideoId(row.url);
    if (!youtubeId || movies.has(row.movieId) || result.some(t => t.youtubeId === youtubeId)) continue;
    movies.add(row.movieId);
    result.push({
      youtubeId, href: en?'/en/movie/'+row.movie.slug:'/movie/' + row.movie.slug + (row.season ? '/sezona/'+row.season.number : ''),
      title: en?(row.movie.originalTitle||row.movie.title):row.title?.includes(row.movie.title) ? row.title : row.movie.title,
      image: row.previewImage ? sharpImage(row.previewImage, 400) : 'https://img.youtube.com/vi/' + youtubeId + '/hqdefault.jpg'
    });
    if (result.length === limit) break;
  }
  return result;
}
