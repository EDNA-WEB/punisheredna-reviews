'use client';
import {useEffect,useState} from 'react';
import type {AudienceReport} from '@/lib/audienceReport';
import s from './Audience.module.css';

const num=(n=0)=>n.toLocaleString('cs-CZ');
const pct=(n:number,d:number)=>d?Math.round(n/d*100)+' %':'—';
const duration=(seconds=0)=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
const dimensions:Record<string,string>={channel:'Zdroj návštěvy',language:"Jazyk článku",host:'Odkazující doména',via:'Bezprostřední příchod',entry:'První stránka webu',source:'UTM zdroj',medium:'UTM médium',campaign:'UTM kampaň',content:'UTM umístění',tag:'Štítek sdílení',country:'Země',deviceType:'Zařízení',browser:'Prohlížeč',os:'Operační systém'};
const names=new Intl.DisplayNames(['cs'],{type:'region'});
const label=(k:string,v:string)=>k==='country'&&/^[A-Z]{2}$/.test(v)?names.of(v)||v:v;
type Google={message?:string;startDate:string;endDate:string;results?:{type:string;error?:string;row?:{clicks:number;impressions:number;ctr:number;position?:number}}[]};

export default function Audience({initial}:{initial:string}){
 const [article,choose]=useState(initial),[days,period]=useState(7),[channel,filter]=useState('');
 const [data,set]=useState<AudienceReport>(),[error,warn]=useState('');
 const [dim,group]=useState('channel'),[query,search]=useState(''),[metric,sort]=useState('views');
 const [placement,place]=useState('denicek'),[copy,msg]=useState('');
 const [google,show]=useState<Google>(),[refresh,reload]=useState(0);
 useEffect(()=>{
   set(undefined);warn('');
   const ctl=new AbortController();
   let busy=false;
   async function load(){
     if(busy)return;
     busy=true;
     try{
       const r=await fetch('/api/admin/audience?'+new URLSearchParams({article,days:String(days),channel}),{signal:ctl.signal,cache:'no-store'});
       if(!r.ok)throw Error();
       const report=await r.json();
       if(!ctl.signal.aborted){set(report);warn('')}
     }catch{if(!ctl.signal.aborted)warn('Přehled nelze obnovit. Zkontrolujte přihlášení.')}
     finally{busy=false}
   }
   void load();
   const timer=setInterval(()=>{if(!document.hidden)void load()},30000);
   return ()=>{ctl.abort();clearInterval(timer)};
 },[article,days,channel,refresh]);
 const selected=data?.items.find(i=>i.key===article);
 const path=selected?.path;
 useEffect(()=>{
   show(undefined);msg('');
   if(article&&!path)return;
   const ctl=new AbortController();
   fetch('/api/admin/audience/google?'+new URLSearchParams({days:String(days),path:path||''}),{signal:ctl.signal,cache:'no-store'}).then(r=>r.json()).then(v=>{if(!ctl.signal.aborted)show(v)}).catch(()=>{if(!ctl.signal.aborted)show({message:'Google není dostupný.',startDate:'',endDate:''})});
   return ()=>ctl.abort();
 },[path,article,days]);
 const items=data?.items||[],groups=data?.groups||[],sources=data?.sources||[];
 const total=groups.find(r=>r.kind==='all');
 const daily=selected?.period??items.reduce((n,i)=>n+i.period,0);
 const lifetime=selected?.total??items.reduce((n,i)=>n+i.total,0);
 const rows=sources.filter(r=>r.kind===dim);
 const byArticle=new Map(groups.filter(r=>r.kind==='article').map(r=>[r.name,r]));
 const ranked=items.map(i=>({...i,stats:byArticle.get(i.key)})).filter(i=>(!article||i.key===article)&&(i.title+' '+i.author.name).toLowerCase().includes(query.toLowerCase()));
 const value=(i:typeof ranked[number])=>metric==='period'?i.period:metric==='seconds'?i.stats?.seconds||0:metric==='readers'?i.stats?.readers||0:i.stats?.views||0;
 ranked.sort((a,b)=>value(b)-value(a)||b.period-a.period);
 const time=new Map(groups.filter(r=>r.kind==='time').map(r=>[r.name,r]));
 const end=data?.at||Date.now();
 const stamps=Array.from({length:days===1?25:days+1},(_,i)=>new Date(end-((days===1?24:days)-i)*(days===1?3600000:86400000)));
 const points=Array.from(new Set(stamps.map(d=>d.toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'})+' '+(days===1?d.toLocaleTimeString('sv-SE',{hour:'2-digit',timeZone:'Europe/Prague'}):'00')+':00')));
 const peak=Math.max(1,...groups.filter(r=>r.kind==='time').map(r=>r.views));
 const [tip,hover]=useState('');
 const url=path?'https://www.kralfilmu.cz'+path+'?'+new URLSearchParams({utm_source:'csfd',utm_medium:'referral',utm_campaign:'kralfilmu',utm_content:placement}):'';
 return <main className={s.root}>
  <header><div><small>KRÁLFILMU / SOUKROMÝ PŘEHLED</small><h1>Čtenost článků</h1></div>
  <button onClick={()=>reload(v=>v+1)}>Obnovit {data&&new Date(data.at).toLocaleTimeString('cs')}</button></header>
  <div className={s.tools}>
   <select aria-label="Článek" value={article} onChange={e=>{choose(e.target.value);search('');hover('');history.replaceState(null,'',location.pathname+(e.target.value?'?article='+encodeURIComponent(e.target.value):''))}}>
    <option value="">Všechny články a blogy</option>{items.map(i=><option key={i.key} value={i.key}>{i.title}</option>)}
   </select>
   <select aria-label="Filtrovat zdroj" value={channel} onChange={e=>filter(e.target.value)}><option value="">Všechny zdroje</option>{sources.filter(r=>r.kind==='channel').map(r=><option key={r.name}>{r.name}</option>)}</select>
   {[1,7,30,90].map(d=><button key={d} aria-pressed={days===d} onClick={()=>{period(d);hover('')}}>{d===1?'24 h':d+' dní'}</button>)}
  </div>
  {error&&<p role="alert">{error}</p>}
  {!data&&!error&&<p>Načítám přehled…</p>}
  {data&&(article&&!selected?<p>Článek není veřejně dostupný.</p>:<>
  {!article&&!channel&&<section><b>Původní přehled · všechny články a blogy</b><p>Za posledních 24 hodin <strong>{num(data.dayViews)}</strong> · Celkem <strong>{num(data.allTime)}</strong> zobrazení, včetně {num(data.legacy)} starších záznamů. Jeden čtenář může mít více zobrazení. Oba součty jsou nezávislé na vybraném období.</p></section>}
  {selected&&<h2><a href={path}>{selected.title} ↗</a></h2>}
  <p>Počítadlo u článku · <b>{num(daily)}</b> za období · <b>{num(lifetime)}</b> od spuštění · všechny zdroje</p>
  {data.unavailable?<p role="alert">Podrobné měření není dostupné. Zobrazeno pouze denní počítadlo.</p>:<>
  <div className={s.cards}>
  {[
   ['Otevření',num(total?.views)],['Unikátní čtenáři',num(total?.readers)],['Noví',num((total?.readers||0)-(total?.returning_count||0))],['Vracející se',num(total?.returning_count)],
   ['Aktivní · 45 s',num(total?.live)],['Průměrný čas',total?.views?duration(total.seconds):'—']
  ].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}
  </div>
  <p>Podrobná data pouze se souhlasem · unikátní prohlížeče za období · aktivita se obnovuje po 30 s.</p>
  <section><header><h2>Otevření v čase</h2><small>{tip||'Vyberte sloupec'}</small></header>
   <div className={s.chart}>{points.map(key=>{
    const row=time.get(key),hint=key+' · '+num(row?.views)+' otevření · '+num(row?.readers)+' čtenářů';
    return <button key={key} aria-label={hint} title={hint} onMouseEnter={()=>hover(hint)} onFocus={()=>hover(hint)} onClick={()=>hover(hint)} style={{height:Math.max(2,(row?.views||0)/peak*100)+'%',opacity:row?1:.22}}/>
   })}</div><header><small>{points[0]}</small><small>{points.at(-1)} · Praha</small></header>
  </section>
  <section><header><h2>Odkud přicházejí</h2><select aria-label="Rozdělení příchodů" value={dim} onChange={e=>group(e.target.value)}>{Object.entries(dimensions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></header>
   <p>{dim==='channel'?'Všechny zdroje · vyberte řádek pro filtrování přehledu.':'Až 100 nejčastějších známých hodnot.'}</p>
   <div className={s.table}><table><thead><tr><th>{dimensions[dim]}</th><th>Otevření</th><th>Podíl</th><th>Čtenáři</th><th>Čas</th><th>Na konci</th></tr></thead>
   <tbody>{rows.map(r=><tr key={r.name}><td>{dim==='channel'?<button onClick={()=>filter(channel===r.name?'':r.name)} aria-pressed={channel===r.name}>{r.name}</button>:label(dim,r.name)}</td>
   <td>{num(r.views)}</td><td>{pct(r.views,dim==='channel'?rows.reduce((n,x)=>n+x.views,0):total?.views||0)}</td><td>{num(r.readers)}</td><td>{duration(r.seconds)}</td><td>{pct(r.d100,r.views)}</td></tr>)}</tbody></table></div>
   {!rows.length&&<p>Pro tento výběr zatím nemáme data.</p>}
  </section>
  <div className={s.duo}><section><h2>Dosah v článku</h2>
   {[total?.d25,total?.d50,total?.d75,total?.d100].map((n,i)=><div className={s.bar} key={i}><span>{25*(i+1)} %</span><progress max={total?.views||1} value={n||0}/><b>{pct(n||0,total?.views||0)}</b></div>)}
   <small>Podíl otevření, kdy se v okně objevila daná část textu.</small>
  </section><section><h2>Autoři · otevření / čtenáři</h2>
  {groups.filter(r=>r.kind==='author').sort((a,b)=>b.views-a.views).map(r=><p key={r.name}>{items.find(i=>i.author.id===r.name)?.author.name||'Bez autora'} · <b>{num(r.views)} / {num(r.readers)}</b> · {duration(r.seconds)}</p>)}
  {!total?.views&&<p>Čekáme na první měření.</p>}</section></div>
  <section><header><h2>Porovnání článků</h2><input placeholder="Článek nebo autor" aria-label="Hledat článek nebo autora" value={query} onChange={e=>search(e.target.value)}/>
  <select value={metric} onChange={e=>sort(e.target.value)} aria-label="Řadit podle"><option value="views">Otevření</option><option value="readers">Čtenáři</option><option value="period">Denní počítadlo</option><option value="seconds">Aktivní čas</option></select></header>
  <div className={s.table}><table><thead><tr><th>Článek / autor</th><th>Otevření</th><th>Čtenáři</th><th>Aktivní</th><th>Čas</th><th>Na konci</th><th>Oko · období¹</th><th>Oko · celkem¹</th></tr></thead>
  <tbody>{ranked.map(i=><tr key={i.key}><td><button className={s.title} onClick={()=>{choose(i.key);history.replaceState(null,'','?article='+encodeURIComponent(i.key));window.scrollTo(0,0)}}>{i.title}</button><small>{i.author.name}</small></td>
   <td>{num(i.stats?.views)}</td><td>{num(i.stats?.readers)}</td><td>{num(i.stats?.live)}</td><td>{i.stats?duration(i.stats.seconds):'—'}</td><td>{pct(i.stats?.d100||0,i.stats?.views||0)}</td><td>{num(i.period)}</td><td>{num(i.total)}</td></tr>)}</tbody></table></div>
  <small>¹ Všechny zdroje, maximálně jednou za čtenáře, článek a kalendářní den.</small>
  </section>
  </>}
  {selected&&<section><h2>Odkaz pro ČSFD</h2><p>Označení rozliší umístění i po zkopírování. Neověřuje konkrétní účet ani odběr.</p>
   <div className={s.tools}><select aria-label="Umístění na ČSFD" value={placement} onChange={e=>{place(e.target.value);msg('')}}><option value="denicek">Deníček</option><option value="profil">Profil</option><option value="diskuse">Diskuse</option><option value="recenze">Recenze</option></select>
   <input readOnly value={url} aria-label="Označený odkaz" onFocus={e=>e.target.select()}/><button onClick={async()=>{try{await navigator.clipboard.writeText(url);msg('Zkopírováno')}catch{msg('Vyberte a zkopírujte adresu v poli')}}}>{copy||'Kopírovat'}</button></div></section>}
  <section><header><h2>Google Search Console</h2><a href="https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Akralfilmu.cz" target="_blank" rel="noreferrer">Otevřít report ↗</a></header>
  <p>{google?.message||(!google?'Načítám…':google.startDate+' – '+google.endDate+' · celé dny do včerejška v čase Google (PT), bez filtru zdrojů. Data mohou být předběžná.')}</p>
  {google?.results?.map(({type,row,error})=><p key={type}><b>{type==='web'?'Vyhledávání':type==='discover'?'Discover':'Google News'}</b> · {error||(row?num(row.clicks)+' kliknutí · '+num(row.impressions)+' zobrazení · CTR '+(row.ctr*100).toFixed(1)+' %'+(row.position?' · pozice '+row.position.toFixed(1):''):'Bez dostupných údajů')}</p>)}
  </section>
  <details><summary>Jak číst výsledky</summary>
   <p>Unikátní čtenář znamená jeden rozpoznaný prohlížeč. Po 30 minutách neaktivity začíná další návštěva. Pokud se čtenář během období vrátil, patří mezi vracející se. Měření začíná udělením souhlasu. Různá zařízení nebo vymazání dat mohou počet zvýšit.</p>
   <p>Zdroj je první známý příchod v kartě. Nová kampaň nebo externí odkaz začínají nové přiřazení. UTM a štítky mohou být přeposlané. Přímá návštěva zahrnuje i skryté zdroje. Bezprostřední příchod ukazuje předchozí rubriku nebo doménu.</p>
   <p>Čas se počítá při viditelném textu do minuty od aktivity. Aktivní jsou prohlížeče se signálem za posledních 45 s. Podrobnosti jsou dostupné 90 dní. Oko počítá přihlášený účet nebo odhad podle IP a prohlížeče. Starší záznamy před spuštěním oka jsou vedeny zvlášť · {num(data.legacy)} za celý web.</p>
  </details>
  </>)}
 </main>;
}
