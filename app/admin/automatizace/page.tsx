import {getServerSession} from 'next-auth';
import {notFound} from 'next/navigation';
import {authOptions} from '@/lib/auth';
import {health} from '@/lib/jobHealth';

export const dynamic='force-dynamic';
const format=(d?:Date|null)=>d?.toLocaleString('cs-CZ',{timeZone:'Europe/Prague',dateStyle:'medium',timeStyle:'short'});
export default async function Monitor(){
 const session=await getServerSession(authOptions);
 if((session?.user as any)?.role!=='ADMIN')notFound();
 const rows=await health();
 return <div className="admin-page"><h1 style={{fontWeight:800,fontSize:30}}>Automatizace</h1>
 <p style={{margin:'8px 0 24px'}}>Čas v Praze · Poslední kontrola panelu {format(new Date())} · <a href="/admin/automatizace">Obnovit</a></p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,310px),1fr))',gap:16}}>
 {rows.map(r=><article key={r.job} style={{padding:20,borderRadius:16,background:'white',color:'#181725',border:'1px solid #e6e3ef'}}>
 <strong style={{color:r.problem?'#b34320':r.state==='V pořádku'?'#087052':'#685e80'}}>{r.state}</strong>
 <h2 style={{fontWeight:750,fontSize:21,margin:'8px 0'}}>{r.name}</h2>
 <p>Interval {r.minutes>=60?r.minutes/60+' h':r.minutes+' min'}{r.job==='box'?' · při návštěvě':''}</p>
 <p>Poslední pokus · {format(r.attempt)||'—'}</p><p>Úspěch · {format(r.success)||r.day||'—'}</p>
 <p style={{fontSize:13,marginTop:12,color:'#685e80'}}>{r.detail}</p>
 </article>)}</div><p style={{marginTop:16}}>U streamovacích služeb je uvedena kontrola dávky. Čas ověření konkrétního filmu najdete na jeho profilu.</p></div>
}
