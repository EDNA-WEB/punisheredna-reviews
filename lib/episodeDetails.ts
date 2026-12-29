import {usableName} from './seriesLanguage';
type Credit={name:string;job?:string;profile_path?:string;character?:string};
type Data={episode_number:number;season_number:number;air_date?:string;runtime?:number;still_path?:string;vote_average?:number;vote_count?:number;images?:{stills?:{file_path:string}[]};guest_stars?:Credit[];crew?:Credit[];translations?:{translations?:{iso_639_1:string;data:{name?:string;overview?:string}}[]}};
export async function episodeDetails(id:number|null,s:number,e?:number){
 if(!id||!e)return null;
 try{
 const r=await fetch('https://api.themoviedb.org/3/tv/'+id+'/season/'+s+'/episode/'+e+'?language=en-US&append_to_response=translations,images',{headers:{Authorization:'Bearer '+process.env.TMDB_READ_ACCESS_TOKEN},signal:AbortSignal.timeout(3500),next:{revalidate:43200}});
 if(!r.ok)return null;
 const x:Data=await r.json();
 if(x.season_number!==s||x.episode_number!==e)return null;
 const translation=(lang:string)=>x.translations?.translations?.find(t=>t.iso_639_1===lang)?.data;
 const crew=(jobs:string[])=>[...new Set((x.crew||[]).filter(c=>jobs.includes(c.job||'')).map(c=>usableName(c.name)).filter(Boolean))].join(', ');
 const paths=[...new Set([x.still_path,...(x.images?.stills||[]).map(i=>i.file_path)].filter((v):v is string=>!!v&&/^\/[\w.-]+$/.test(v)))].slice(0,20);
 return {cs:translation('cs'),en:translation('en'),runtime:x.runtime,air:x.air_date,stills:paths,guests:(x.guest_stars||[]).filter(g=>usableName(g.name)).slice(0,9),director:crew(['Director']),writers:crew(['Writer','Screenplay','Teleplay','Story']),score:x.vote_count&&x.vote_average?Math.round(x.vote_average*10):null};
 }catch{return null}
}
