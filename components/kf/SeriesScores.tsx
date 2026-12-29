import {prisma} from '@/lib/prisma';
import s from './SeriesHub.module.css';
export default async function SeriesScores({base,ep,number,entries,en}:{base:string;ep:string;number:number;entries:{number:number;score:number|null;tmdb?:number}[];en:boolean}){
 const slug=base.split('/movie/')[1].split('/')[0];
 const other=await prisma.$queryRaw<{sn:number;n:number;score:number}[]>`SELECT s.number sn,e.number n,round(avg(r.value)*20)::int score FROM "Movie" m JOIN "Season" s ON m.id=s."movieId" JOIN "Episode" e ON s.id=e."seasonId" JOIN "Rating" r ON r."episodeId"=e.id WHERE m.slug=${slug} AND m.approved AND s.number<>${number} GROUP BY s.number,e.number ORDER BY s.number,e.number`;
 const rows=[...other,...entries.map(e=>({sn:number,n:e.number,score:e.score??e.tmdb??null,external:e.score==null&&!!e.tmdb}))];
 if(!rows.some(r=>r.score!=null))return null;
 return <details className={s.graph}><summary>{en?'Episode ratings':'Hodnocení epizod'}</summary>
 <p>{en?'Reader scores · * TMDB for this season where reader votes are missing.':'Hodnocení čtenářů · * TMDB u dílů této série bez hlasů čtenářů.'}</p>
 {[...new Set(rows.map(r=>r.sn))].sort((a,b)=>a-b).map(sn=><div className={s.heat} key={sn}><a href={base+sn}>S{sn}</a>
 {rows.filter(r=>r.sn===sn).map(r=><a href={base+sn+ep+r.n} key={r.n}><b>{r.score==null?'—':r.score+'%'+('external' in r&&r.external?'*':'')}</b><i style={{height:(r.score||0)*.8+2}}/>E{r.n}</a>)}</div>)}
 </details>
}
