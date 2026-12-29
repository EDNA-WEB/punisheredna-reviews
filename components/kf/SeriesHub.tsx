import {windowEpisodes} from '@/lib/airDates';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {calendar,latestEpisodes,dayStart,inProgress,type ShowEntry} from '@/lib/episodeFeed';
import s from './SeriesHub.module.css';
export function episodeLink(m:ShowEntry,en:boolean){
 if(m.external)return 'https://www.themoviedb.org/tv/'+m.tmdbId+'/season/'+m.sn+'/episode/'+m.ep;
 if(m.profile)return (en?'/en/movie/':'/movie/')+m.slug;
 return (en?'/en/movie/':'/movie/')+m.slug+(en?'/season/':'/sezona/')+m.sn+(en?'/episode/':'/epizoda/')+m.ep;
}
export function episodeCode(m:ShowEntry){return 'S'+String(m.sn).padStart(2,'0')+'E'+String(m.ep).padStart(2,'0')}
export default async function SeriesHub({en,view}:{en:boolean;view?:string}){
 const user=((await getServerSession(authOptions))?.user as {id?:string})?.id;
 const [schedule,watching,news]=await Promise.all([calendar(),user?inProgress(user):[],user?latestEpisodes(user):[]]);
 const t=(cz:string,eng:string)=>en?eng:cz;
 const base=en?'/en/tv':'/serialy',day=86400000,today=+dayStart();
 const options=[['soon',t('Kalendář','Calendar')],['past',t('Právě vyšlo','Just released')],['mine',t('Moje seriály','My shows')]];
 const selected=options.some(o=>o[0]===view)?view:'soon';
 const days=(m:ShowEntry)=>Math.floor((Number(m.air)-today)/day);
 if(selected!=='mine'&&schedule.filter(m=>(days(m)<0)===(selected==='past')).length<12){
  const extra=await windowEpisodes(selected==='past').catch(()=>[]);
  for(const m of extra)if(!schedule.some(a=>a.slug===m.slug&&a.sn===m.sn&&a.ep===m.ep))schedule.push(m);
 }
 const rank=(m:ShowEntry)=>m.external?1:0;
 const upcoming=schedule.filter(m=>days(m)>=0).sort((a,b)=>rank(a)-rank(b)||days(a)-days(b));
 const past=schedule.filter(m=>days(m)<0).sort((a,b)=>rank(a)-rank(b)||days(b)-days(a));
 function cards(items:ShowEntry[],progress=false){
 return <div className={s.rail}>{items.map((m,i)=><a href={episodeLink(m,en)} key={m.slug+'-'+episodeCode(m)}>
 {m.poster&&<img src={m.poster.replace('/original/','/w185/')} loading={i<2?"eager":"lazy"} alt=""/>}
 <div><small>{progress?t('Další díl','Up next'):days(m)===0?t('Dnes','Today'):days(m)===1?t('Zítra','Tomorrow'):days(m)>1?t('Za ','In ')+days(m)+t(days(m)<5?' dny':' dní',' days'):t('Vyšlo','Released')}</small>
 <b>{en&&m.originalTitle||m.title}{m.external?" ↗":""}</b><span>{episodeCode(m)} {m.air&&' · '+m.air.toLocaleDateString(en?'en-GB':'cs-CZ',{timeZone:'UTC',day:'numeric',month:'short'})}</span>
 {progress&&<><progress max={m.episodes} value={m.seen}/><span>{m.seen} / {m.episodes}</span></>}
 </div></a>)}</div>
 }
 return <section id="episodes" className={s.hub}><nav>{options.map(([id,text])=><a key={id} href={base+'?view='+id+'#episodes'} aria-current={selected===id?'page':undefined}>{text}{id==='mine'&&news.length?' · '+news.length:''}</a>)}<a href="#catalog">{t('Katalog','Catalogue')} ↓</a></nav>
 {selected==='mine'?<>
 {user?<>{!!news.length&&<><h2>{t('Nové díly v Chci vidět','New on your watchlist')}</h2>{cards(news)}</>}
 <h2>{t('Rozkoukané seriály','Continue watching')}</h2>{watching.length?cards(watching,true):<p>{t('Označte díl jako viděný. Zde najdete první nezhlédnutý díl.','Mark episodes as watched to see your first unwatched episode here.')}</p>}</>:<a href={en?'/en/login':'/login'}>{t('Přihlásit se pro osobní přehled','Sign in to track your shows')} →</a>}
 <p>{t('Přidejte seriál do Chci vidět. Nové nezhlédnuté díly tu uvidíte sedm dní.','Add shows to your watchlist to see new unwatched episodes for seven days.')}</p></>:<>
 <h2>{selected==='past'?t('Posledních sedm dní','Last seven days'):t('Premiéry epizod','Episode premieres')}</h2>
 {(selected==='past'?past:upcoming).length?cards(selected==='past'?past:upcoming):<p>{t('V tomto období zatím nemáme potvrzená data premiér.','No confirmed air dates in this period yet.')}</p>}
 <p>{t('Nejdříve v katalogu KrálFilmu · TMDB · Původní premiéry · místní dostupnost se může lišit.','KrálFilmu titles first · TMDB · Original air dates · local availability may vary.')}</p>
 </>}</section>
}
