// Explicit editorial pause. No expiry or automatic restart.
export const catalogBackfill=false;
export function newFilm(release?:string|null,now=Date.now()){
 if(!release||!/^\d{4}-\d{2}-\d{2}$/.test(release))return false;
 const day=new Date(release);
 return Number.isFinite(+day)&&day.toISOString().slice(0,10)===release&&
   release>=new Date(now-14*86400000).toISOString().slice(0,10);
}
