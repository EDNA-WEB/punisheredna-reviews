export type Attribution={host:string;source:string;medium:string;campaign:string;content:string;tag:string;entry:string};
export type Trail={first:Attribution;via:string;at:number};
export function clean(v:unknown){
  if(typeof v!=='string'||/@|https?:|[?&#=]|\d{9,}/i.test(v))return '';
  return v.trim().replace(/[^\p{L}\p{N}_. -]/gu,'').slice(0,72);
}
export function hostName(v:unknown){
  if(typeof v!=='string'||v.length>150||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(v))return '';
  return v.toLowerCase().replace(/^www\./,'');
}
const own=(h:string)=>h==='kralfilmu.cz'||h.endsWith('.kralfilmu.cz');
export function section(path:string){
 const key=path.split('/')[1];
 if(!key)return 'Titulka';
 return ({news:'Článek',blog:'Blog',movie:'Film / seriál',osobnost:'Osobnost',novinky:'Novinky',sdilet:'Sdílený odkaz',kino:'Kino',trailery:'Trailery',rebricky:'Žebříčky',filmy:'Filmy',serialy:'Seriály'} as Record<string,string>)[key]||'Ostatní';
}
export function advance(url:string,ref:string,old:Trail|null,previous:string,now:number):Trail{
 const u=new URL(url),q=u.searchParams;
 let host='',refSection='';
 try{const r=new URL(ref);host=hostName(r.hostname);if(own(host))refSection=section(r.pathname)}catch{}
 const external=!!host&&!own(host);
 const tag=u.pathname.startsWith('/sdilet/')?clean(q.get('s')):'';
 const first:Attribution={host:external?host:'',source:clean(q.get('utm_source')),medium:clean(q.get('utm_medium')),campaign:clean(q.get('utm_campaign')),content:clean(q.get('utm_content')),tag,entry:section(u.pathname)};
 if(!first.source&&q.has('gclid')){first.source='google';first.medium||='cpc'}
 if(!first.source&&q.has('fbclid'))first.source='Meta (fbclid)';
 const fresh=external||first.source||first.campaign||tag||!old||now-old.at>=1800000;
 return {first:fresh?first:old.first,via:external?host:previous||refSection||'Vstup',at:now};
}
export function dimensions(trail?:Trail){
 const a=trail?.first,host=hostName(a?.host);
 const source=clean(a?.source).toLowerCase(),medium=clean(a?.medium).toLowerCase(),tag=clean(a?.tag);
 let channel='Přímá / neznámá';
 if(source==='csfd'||source==='csfd.cz')channel='ČSFD (označené)';
 else if(source||medium)channel=source?'Kampaň · '+source:'Kampaň';
 else if(tag)channel='Sdílený odkaz';
 else if(host==='news.google.com')channel='Google News';
 else if(/^(?:[a-z0-9-]+\.)*google\.(?:com|cz|sk|de|at|pl|co.uk|fr|it|es)$/.test(host)||host==='com.google.android.googlequicksearchbox')channel='Google (nerozlišeno)';
 else if(host){
   const sites:Record<string,string>={'seznam.cz':'Seznam','bing.com':'Bing','duckduckgo.com':'DuckDuckGo','facebook.com':'Facebook','fb.com':'Facebook','instagram.com':'Instagram','threads.net':'Threads','t.co':'X','x.com':'X','twitter.com':'X','youtube.com':'YouTube','tiktok.com':'TikTok','reddit.com':'Reddit','linkedin.com':'LinkedIn','pinterest.com':'Pinterest','chatgpt.com':'ChatGPT','perplexity.ai':'Perplexity','csfd.cz':'ČSFD','t.me':'Telegram','whatsapp.com':'WhatsApp'};
   channel=Object.entries(sites).find(([domain])=>host===domain||host.endsWith('.'+domain))?.[1]||'Odkaz z webu';
 }
 return {channel,host,source,medium,campaign:clean(a?.campaign),content:clean(a?.content),tag,entry:clean(a?.entry),via:clean(trail?.via)};
}
