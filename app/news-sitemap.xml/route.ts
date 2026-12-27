import {prisma} from '@/lib/prisma';
import {siteUrl} from '@/lib/publicSite';
import {publishedNewsFilterForMember} from '@/lib/publishedFilter';
import {escapeHtml} from '@/lib/markdown';

export async function GET(){
 const since=new Date(Date.now()-48*3600000);
 const rows=await prisma.newsPost.findMany({
   where:{AND:[publishedNewsFilterForMember(false),{OR:[{publishAt:{gte:since}},{publishAt:null,createdAt:{gte:since}}]}]},
   select:{slug:true,title:true,createdAt:true,publishAt:true},take:1000,orderBy:{createdAt:'desc'}
 });
 const items=rows.map(n=>`<url><loc>${siteUrl}/news/${encodeURIComponent(n.slug)}</loc><news:news><news:publication><news:name>KrálFilmu.cz</news:name><news:language>cs</news:language></news:publication><news:publication_date>${(n.publishAt||n.createdAt).toISOString()}</news:publication_date><news:title>${escapeHtml(n.title)}</news:title></news:news></url>`).join('');
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${items}</urlset>`,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, s-maxage=300'}});
}
