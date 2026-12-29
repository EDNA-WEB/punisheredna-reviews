type EpisodeInfo={episode_number:number;vote_average?:number;still_path?:string;runtime?:number;air_date?:string;name?:string;overview?:string};
type SeasonInfo={overview?:string;episodes?:EpisodeInfo[]};
export async function englishSeason(id:number|null,number:number):Promise<SeasonInfo|null>{
 const token=process.env.TMDB_READ_ACCESS_TOKEN;
 if(!token||!id)return null;
 try{
 const response=await fetch('https://api.themoviedb.org/3/tv/'+id+'/season/'+number+'?language=en-US',{headers:{Authorization:'Bearer '+token},next:{revalidate:86400},signal:AbortSignal.timeout(3500)});
 return response.ok?await response.json():null;
 }catch{return null}
}
