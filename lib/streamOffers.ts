export const services=['Netflix','HBO Max','Disney+','Prime Video','Apple TV'];
export const providerIds=['8','1899|384','337','119|9','350'];
export const modes=['flatrate','free','ads','rent','buy'] as const;
export type Offer={id:number;name:string;mode:typeof modes[number];logo:string|null;url?:string};
export type Snapshot={items:Offer[];link:string|null};
export type Card={slug:string;title:string;poster:string;provider:string;fresh:boolean};
export function regionOf(country:string|null){
 const region=country?.toUpperCase()||'';
 return /^[A-Z]{2}$/.test(region)&&!['XX','ZZ','EU'].includes(region)?region:'CZ';
}
export function normalize(raw:any,country:string):Snapshot{
 if(!raw?.results||typeof raw.results!=='object'||Array.isArray(raw.results))throw Error('Missing providers');
 const region=raw.results[country];
 const items:Offer[]=[];
 const seen=new Set<string>();
 for(const mode of modes){
   const rows=region?.[mode]||[];
   if(!Array.isArray(rows))throw Error('Invalid offers');
   for(const p of rows){
    if(!Number.isInteger(p.provider_id)||!p.provider_name||seen.has(mode+p.provider_id))continue;
    seen.add(mode+p.provider_id);
    items.push({id:p.provider_id,name:p.provider_name,mode,logo:/^\/[\w.-]+$/.test(p.logo_path)?'https://image.tmdb.org/t/p/w92'+p.logo_path:null});
   }
 }
 const link=region?.link;
 return {items,link:typeof link==='string'&&/^https:\/\/(www\.)?themoviedb\.org\//i.test(link)?link:null};
}
export function additions(old:Snapshot|undefined,dates:Record<string,string>,next:Snapshot,now:string){
 const current:Record<string,string>={};
 for(const p of next.items.filter(p=>p.mode==='flatrate')){
   if(!old)continue;
   if(!old.items.some(x=>x.mode==='flatrate'&&x.id===p.id))current[p.id]=now;
   else if(dates[p.id])current[p.id]=dates[p.id];
 }
 return current;
}
export function serviceLink(name:string,raw:string){
 const allowed:Record<string,string>={'netflix':'netflix.com','disney+':'disneyplus.com','max':'max.com','hbo max':'hbomax.com','apple tv':'tv.apple.com','apple tv+':'tv.apple.com','amazon prime video':'primevideo.com','prime video':'primevideo.com'};
 try{
  const url=new URL(raw),host=allowed[name.toLowerCase()];
  if(host&&url.protocol==='https:'&&(url.hostname===host||url.hostname.endsWith('.'+host))&&url.pathname.length>2)return url.href;
 }catch{}
 return undefined;
}
