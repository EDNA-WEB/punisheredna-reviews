import {tmdbGetLiveBoxOffice} from '@/lib/tmdb';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {publishedEditions,publicEnglishIds} from '@/lib/publishedEditions';
import {computeBlendedPercent} from '@/lib/rating';
import {returnStatus} from '@/lib/kfReturn';
import {moneyEN,englishGenre} from '@/lib/englishLabels';
import TrailerButton from '@/components/article/TrailerButton';
import MovieDiscussionSection from '@/components/MovieDiscussionSection';
import WatchlistButton from '@/components/WatchlistButton';
import RateTen from '@/components/kf/RateTen';
import {prisma} from '@/lib/prisma';
import {movieVisibleFilter} from '@/lib/publishedFilter';
import {notFound} from 'next/navigation';
import {Czech} from '@/components/EditionBar';
import {cache} from 'react';
import KfFilm from '@/components/kf/KfFilm';
type Props={params:Promise<{section:string;key:string}>};
async function details(id:number|null,type:string){
 const token=process.env.TMDB_READ_ACCESS_TOKEN;
 if(!id||!token)return null;
 try{
 const res=await fetch('https://api.themoviedb.org/3/'+type+'/'+id+'?language=en-US&append_to_response=videos,credits,images&include_image_language=en,null',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(3500),next:{revalidate:86400}});
 return res.ok?await res.json():null;
 }catch{return null}
}
const load=cache(async(section:string,slug:string)=>{
 if(section==='person'){
 const p=await prisma.person.findFirst({where:{slug,approved:true},select:{tmdbId:true,name:true,photo:true,birthPlace:true}});
 if(!p)notFound();
 const d=await details(p.tmdbId,'person');
 return {type:'person' as const,title:p.name,image:p.photo,summary:d?.biography||'',info:d?.place_of_birth||p.birthPlace,cs:'/osobnost/'+slug,label:'People',video:''};
 }
 if(section!=='movie')notFound();
 const m=await prisma.movie.findFirst({where:{slug,approved:true,...movieVisibleFilter()},select:{id:true,seasons:{select:{number:true,episodeCount:true,year:true},orderBy:{number:'asc'}},releaseDate:true,screenplay:true,genres:true,distributor:true,ageRating:true,tmdbVoteAverage:true,tmdbVoteCount:true,budget:true,boxOffice:true,domesticBoxOffice:true,internationalBoxOffice:true,ratings:{where:{seasonId:null,episodeId:null},select:{value:true,userId:true}},photos:{where:{episodeId:null},orderBy:{order:'asc'},select:{thumbnail:true,full:true}},premiereDates:{select:{type:true,releaseDate:true},orderBy:{releaseDate:'asc'}},tmdbId:true,title:true,originalTitle:true,contentType:true,poster:true,year:true,runtimeMinutes:true,director:true}});
 if(!m)notFound();
 const tv=m.contentType==='Seriál',d=await details(m.tmdbId,tv?'tv':'movie');
 const video=d?.videos?.results?.find((v:any)=>v.site==='YouTube'&&v.type==='Trailer'&&/^[\w-]{11}$/.test(v.key))?.key;
 return {type:'film' as const,d,m,title:d?.name||d?.title||m.originalTitle||m.title,image:d?.poster_path?'https://image.tmdb.org/t/p/w500'+d.poster_path:m.poster,summary:d?.overview||'',cs:'/movie/'+slug,label:tv?'TV Show':'Movie',video,info:[m.year,m.runtimeMinutes&&m.runtimeMinutes+' min',d?.genres?.map((g:any)=>g.name).join(', '),m.director&&'Directed by '+m.director].filter(Boolean).join(' · ')};
});
export async function generateMetadata({params}:Props){
 const {section,key}=await params;
 const p=await load(section,key),url='/en/'+section+'/'+key;
 return {title:p.title,description:p.summary.slice(0,170)||p.title,robots:!p.summary?{index:false}:undefined,alternates:{canonical:url,languages:{en:url,cs:p.cs}},openGraph:{title:p.title,url,locale:'en_US',images:p.image?[p.image]:[]}};
}
export default async function Profile({params}:Props){
 const {section,key}=await params,p=await load(section,key);
 if(p.type==='person')return <div className="kf kf-film"><header className="kf-fh"><div className="kf-w kf-fh-in"><div className="kf-fh-poster">{p.image&&<img src={p.image} alt={p.title}/>}</div><div className="kf-fh-main"><span className="kf-tag">People</span><h1>{p.title}</h1><p>{p.info}</p><Czech href={p.cs}/></div></div></header><div className="kf-w" style={{paddingBlock:36,maxWidth:780,whiteSpace:'pre-line'}}>{p.summary}</div></div>;
 const {d,m}=p;
 const user=(await getServerSession(authOptions))?.user as {id?:string;role?:string}|undefined;
 const viewerId=user?.id;
 const movieId=m.id;
 const [watch,follow,comments,related]=await Promise.all([
 viewerId?prisma.watchlistItem.findUnique({where:{userId_movieId:{movieId,userId:viewerId}},select:{id:true}}):null,
 viewerId?prisma.movieDiscussionFollow.findUnique({where:{userId_movieId:{movieId,userId:viewerId}},select:{movieId:true}}):null,
 prisma.comment.findMany({where:{movieId,parentId:null},orderBy:{createdAt:'desc'},include:{user:{select:{name:true,role:true,avatar:true}},likes:true,replies:{orderBy:{createdAt:'asc'},include:{user:{select:{name:true,role:true,avatar:true}},likes:true}}}}),
 prisma.newsPost.findMany({where:{movieId,id:{in:await publicEnglishIds()},isDraft:false,OR:[{publishAt:null},{publishAt:{lte:new Date()}}]},select:{slug:true,title:true,coverImage:true,createdAt:true,publishAt:true},take:4,orderBy:{createdAt:'desc'}})
 ]);
 const editions=new Map((await publishedEditions(related.map(n=>n.slug))).map(e=>[e.cs,e]));
 const discussion=comments.map(c=>({...c,createdAt:c.createdAt.toISOString(),replies:c.replies.map(r=>({...r,createdAt:r.createdAt.toISOString()}))}));
 const date=m.premiereDates[0]?.releaseDate||m.releaseDate;
 const upcoming=!!date&&date>new Date();
 const theatrical=!m.premiereDates.length||m.premiereDates.some(p=>p.type!=='VOD');
 const live=theatrical&&m.tmdbId&&m.contentType!=='Seriál'?await tmdbGetLiveBoxOffice(m.tmdbId):null;
 const budget=live?.budget??m.budget;
 const gross=live?.boxOffice??m.boxOffice;
 const ret=theatrical?returnStatus(Number(gross),Number(budget)):null;
 const cast=(d?.credits?.cast||[]).slice(0,9);
 const people=cast.length?await prisma.person.findMany({where:{approved:true,tmdbId:{in:cast.map((c:any)=>c.id)}},select:{tmdbId:true,slug:true}}):[];
 const credits=[['Director',m.director],['Screenplay',m.screenplay],['Countries',d?.production_countries?.map((country:any)=>country.name).join(', ')],['Distributor',m.distributor],['Budget',theatrical&&budget?moneyEN(Number(budget)):null],['Worldwide gross',theatrical&&gross?moneyEN(Number(gross)):null],['Age rating',m.ageRating],['Production',d?.production_companies?.slice(0,3).map((c:any)=>c.name).join(', ')],['Release date',d?.release_date||d?.first_air_date]].filter(pair=>pair[1]).map(([label,value])=>({label,value}));
 return <KfFilm en f={{watchSlug:m.tmdbId?key:undefined,full:m.photos.map(ph=>ph.full||ph.thumbnail),finance:theatrical&&m.contentType!=='Seriál'?{slug:key,budget:Number(budget||0),world:Number(gross||0),domestic:Number(m.domesticBoxOffice||0),intl:Number(m.internationalBoxOffice||0)}:undefined,title:p.title,originalTitle:m.originalTitle,kind:p.label,year:m.year,runtime:m.runtimeMinutes?m.runtimeMinutes+' min':null,genres:d?.genres?.map((g:any)=>g.name)||(m.genres||'').split(',').map(g=>englishGenre(g.trim())).filter(Boolean),poster:p.image,backdrop:m.photos[0]?.thumbnail|| (d?.backdrop_path?'https://image.tmdb.org/t/p/w1280'+d.backdrop_path:null),synopsis:p.summary,facts:[...credits.filter(c=>['Director','Countries'].includes(c.label)),...(date?[{label:'Premiere',value:date.toLocaleDateString('en-GB')}]:[]),...(m.runtimeMinutes?[{label:'Runtime',value:m.runtimeMinutes+' min'}]:[])],credits,percent:computeBlendedPercent(m.ratings,m.tmdbVoteAverage,m.tmdbVoteCount),ratingCount:m.ratings.length,ret,retLine:ret?'Budget '+moneyEN(Number(budget))+' · Gross '+moneyEN(Number(gross)):null,
 cast:cast.map((c:any)=>{const person=people.find(x=>x.tmdbId===c.id);return {name:c.name,photo:c.profile_path?'https://image.tmdb.org/t/p/w185'+c.profile_path:null,meta:c.character,href:person?'/en/person/'+person.slug:null}}),
 gallery:m.photos.length?m.photos.map(i=>i.thumbnail||i.full):(d?.images?.backdrops||[]).slice(0,9).map((b:any)=>'https://image.tmdb.org/t/p/w500'+b.file_path),news:related.filter(n=>editions.has(n.slug)).map(n=>{const e=editions.get(n.slug);return {title:e?.title||n.title+' (CS)',href:e?'/en/news/'+e.slug:'/news/'+n.slug,image:n.coverImage,date:(n.publishAt||n.createdAt).toLocaleDateString('en-GB')}}),
 seasons:m.seasons.map(season=>({href:'/en/movie/'+key+'/season/'+season.number,label:'Season '+season.number,meta:[season.year,season.episodeCount+' episodes'].filter(Boolean).join(' · ')}))}}
 actions={<>{p.video&&<TrailerButton youtubeId={p.video} title={p.title}/>}{viewerId?<WatchlistButton en movieId={movieId} initialInWatchlist={!!watch}/>:<a className="kf-btn gd" href={'/en/login?callbackUrl='+encodeURIComponent('/en/movie/'+key)}>Watchlist</a>}</>}
 discussion={<MovieDiscussionSection movieId={movieId} comments={discussion} viewerId={viewerId} isAdmin={user?.role==='ADMIN'} isFollowing={!!follow}/>}
 rate={upcoming?<p className="kf-rate-note">Rating opens after the premiere on {date?.toLocaleDateString('en-GB')}.</p>:<RateTen en movieId={movieId} initialValue={m.ratings.find(r=>r.userId===viewerId)?.value||0} loggedIn={!!viewerId}/>}/>;
}
