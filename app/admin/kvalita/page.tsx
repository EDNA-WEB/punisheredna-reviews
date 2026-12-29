import {getServerSession} from 'next-auth';
import {notFound} from 'next/navigation';
import {authOptions} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
export const dynamic='force-dynamic';
export default async function Quality({searchParams}:{searchParams:Promise<{filter?:string;page?:string}>}){
 const session=await getServerSession(authOptions);
 if((session?.user as any)?.role!=='ADMIN')notFound();
 const {filter,page}=await searchParams;
 const [films,people,video,care]=await Promise.all([
 prisma.movie.findMany({where:{approved:true},select:{id:true,title:true,slug:true,contentType:true,year:true,tmdbId:true,poster:true,trailerUrl:true,synopsis:true},orderBy:{title:'asc'}}),
 prisma.person.count({where:{approved:true,OR:[{photo:null},{photo:''}]}}),
 prisma.$queryRaw<{movie:string;url:string;status:number}[]>`SELECT * FROM "KfVideoIssue"`.catch(()=>[]),
 prisma.$queryRaw<{movie:string;failed:boolean}[]>`SELECT movie,failed FROM "KfCare"`.catch(()=>[])
 ]);
 const links=new Map(video.map(v=>[v.movie,v])),errors=new Set(care.filter(c=>c.failed).map(c=>c.movie));
 const keys=new Map<string,number>();
 const ids=(m:typeof films[number])=>[m.tmdbId&&m.contentType+'#'+m.tmdbId,m.year&&m.contentType+'#'+m.title.toLowerCase().trim()+'#'+m.year].filter(Boolean) as string[];
 for(const m of films)for(const id of ids(m))keys.set(id,(keys.get(id)||0)+1);
 const groups=['Možné duplicity','Chybí plakát','Chybí popis','Chybí trailer','Prověřit YouTube','Chybí TMDB ID','Chyba synchronizace'];
 const data=films.map(m=>({m,flags:[ids(m).some(id=>keys.get(id)!>1),!m.poster,!m.synopsis?.trim(),!m.trailerUrl,!!m.trailerUrl&&links.get(m.id)?.url===m.trailerUrl,!m.tmdbId,errors.has(m.id)]}));
 const n=groups[Number(filter)]?Number(filter):0;
 const list=data.filter(d=>d.flags[n]);
 const pages=Math.max(1,Math.ceil(list.length/40)),p=Math.min(pages,Math.max(1,parseInt(page||'1')||1));
 return <div className="admin-page"><h1 className="text-3xl font-bold">Kvalita databáze</h1>
 <p className="my-4">{films.length} titulů · {care.length} prověřeno synchronizací · {people} osob bez fotografie · <a href="/admin/automatizace">Stav automatizace ↗</a></p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10}}>{groups.map((g,i)=><a key={i} style={{padding:14,borderRadius:12,background:i===n?'#5e32c9':'#efedf8',color:i===n?'white':'#211735'}} href={'?filter='+i}>{g}<strong style={{display:'block',fontSize:24}}>{data.filter(d=>d.flags[i]).length}</strong></a>)}</div>
 <p className="my-4">{n===0?'Shoda TMDB ID nebo názvu a roku v rámci typu. Záznamy se neslučují automaticky.':n===4?'YouTube oEmbed odmítl požadavek. Ověřte přehrání ručně, může jít i o omezení služby.':'Automaticky doplňujeme chybějící údaje u titulů s jednoznačným TMDB ID.'}</p>
 {list.slice((p-1)*40,p*40).map(({m})=><div key={m.id} className="flex flex-wrap gap-3 justify-between py-3 border-b"><a href={'/movie/'+m.slug}>{m.title} · {m.year} · {m.contentType} · TMDB {m.tmdbId||'—'} {n===4?'HTTP '+links.get(m.id)?.status:''}</a><a href={'/admin/movies/'+m.id+'/edit'}>Upravit →</a></div>)}
 <div className="flex gap-4 my-5">{p>1&&<a href={'?filter='+n+'&page='+(p-1)}>← Zpět</a>}{p} / {pages}{p<pages&&<a href={'?filter='+n+'&page='+(p+1)}>Další →</a>}</div></div>
}
