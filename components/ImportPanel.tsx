'use client';
import {useEffect,useRef,useState} from 'react';
import sample from '@/lib/dataExample.json';
import TmdbPicker from './TmdbPicker';
import {splitStory,type English} from '@/lib/edition';
import {type Story} from '@/lib/storyImport';
import {uploadEditorialImage} from '@/lib/editorUpload';
import {excerpt} from '@/lib/markdown';
import s from './Studio.module.css';

type Snapshot=Story & {en?:English;publishAt:string};
export default function ImportPanel({current,apply,busy,onBusy,storageKey,slug,allowImport}:{
 current:Snapshot;apply:(data:Snapshot)=>void;busy:boolean;onBusy:(v:boolean)=>void;storageKey:string;slug?:string;allowImport:boolean
}){
 const [json,paste]=useState('');
 function importText(){
  try{
   if(!json.trim().startsWith('{'))throw Error('Vložte JSON dokument.');
   const {story,en}=splitStory(json);
   if((current.title||current.body||current.en||current.tags.length||current.coverImage||current.summary)&&!confirm('Nahradit obsah formuláře? Na serveru se nic nezmění.'))return;
   apply({...story,en,publishAt:''});paste('');setMessage('Načteno. Uložte koncept.');
  }catch(e){setMessage(e instanceof SyntaxError?'Neplatný JSON · '+e.message:(e as Error).message)}
 }
 const [message,setMessage]=useState('');
 const [status,setStatus]=useState('');
 const [history,setHistory]=useState<{at:string;data:Snapshot}[]>([]);
 const cache=useRef(new Map<File,string>());
 const [files,choose]=useState<File[]>([]);
 const [pending,review]=useState<string[]>([]);
 const [chosen,select]=useState<Record<string,string>>({});
 const raw=JSON.stringify(current);
 const last=useRef(raw);
 useEffect(()=>{
   try{setHistory(JSON.parse(sessionStorage.getItem(storageKey)||'[]'))}catch{setStatus('Místní historie nedostupná.')}
 },[storageKey]);
 useEffect(()=>{
   if(raw===last.current||busy)return;
   const timer=setTimeout(()=>{
     try{
       const list=[{at:new Date().toLocaleString('cs'),data:JSON.parse(raw)},...JSON.parse(sessionStorage.getItem(storageKey)||'[]')].slice(0,8);
       sessionStorage.setItem(storageKey,JSON.stringify(list));
       last.current=raw;setHistory(list);setStatus('Uloženo v této kartě · '+list[0].at);
     }catch{setStatus('Záloha se nezdařila. Uložte koncept ručně.')}
   },1800);
   return ()=>clearTimeout(timer);
 },[raw,busy,storageKey]);
 async function run(){
   const docs=files.filter(f=>/\.(md|markdown|json)$/i.test(f.name));
   if(docs.length!==1||new Set(files.map(f=>f.name)).size!==files.length){setMessage('Vyberte jeden článek a soubory s unikátními názvy.');return}
   if((current.title||current.body||current.coverImage||current.summary||current.tags.length)&&!confirm('Nahradit obsah formuláře? Změny na serveru se neprovedou.'))return;
   onBusy(true);
   try{
     const input=await docs[0].text();
     const wanted=new Map<string,File>();
     splitStory(input,name=>{
       const file=files.find(f=>f.name===name);
       if(chosen[name])return chosen[name];
       if(!file)throw Error('Chybí soubor '+name);
       wanted.set(name,file);return name;
     });
     if(wanted.size&&!pending.length){
       review([...wanted.keys()]);
       setMessage('Vyberte záběry TMDB. Pouze zbývající soubory se nahrají na Cloudinary.');
       return;
     }
     for(const [name,file] of wanted){
       setMessage('Nahrávám '+name);
       if(!cache.current.has(file))cache.current.set(file,await uploadEditorialImage(file));
     }
     const {story,en}=splitStory(input,name=>chosen[name]||cache.current.get(wanted.get(name)!)!);
     apply({...story,en,publishAt:''});
     review([]);select({});choose([]);cache.current.clear();
     setMessage('Načteno do formuláře. Zkontrolujte článek a uložte koncept.');
   }catch(e){setMessage(e instanceof Error?e.message:'Import selhal.')}
   finally{onBusy(false)}
 }
 return <div className={s.root}>
 {allowImport&&<details><summary>Import článku · JSON / Markdown</summary>
 <textarea rows={json?10:3} aria-label="JSON článku" value={json} onChange={e=>paste(e.target.value)} placeholder="Vložte celý článek v JSON"/>
 <div className={s.row}><button type="button" disabled={busy||!json} onClick={importText}>Načíst JSON článku</button>
 <button type="button" onClick={()=>paste(JSON.stringify(sample,null,2))}>Vzor finanční analýzy CZ + EN</button>
 <a href="/data-schema.txt" target="_blank">Schéma a CSV</a><a href="/data-demo" target="_blank">Ukázkový článek</a></div>
 <p>Vyberte článek společně s fotografiemi. Odkazujte na ně jménem souboru, například poster.jpg.</p>
 <input type="file" multiple accept=".md,.markdown,.json,image/*" disabled={busy} onChange={e=>{review([]);select({});cache.current.clear();choose(Array.from(e.target.files||[]));setMessage('')}} style={{maxWidth:'100%'}}/>
 {pending.map(name=><fieldset key={name} disabled={busy} className={s.asset}>
 <strong>{name}</strong>
 {chosen[name]?<><img style={{width:140}} alt="TMDB" src={chosen[name]}/><button type="button" onClick={()=>select({...chosen,[name]:''})}>Změnit</button></>:<TmdbPicker auto initial={name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ')} pick={url=>select({...chosen,[name]:url})}/>}
 </fieldset>)}
 <button type="button" disabled={busy||!files.length} onClick={run}>{pending.length?'Importovat · Cloudinary '+pending.filter(n=>!chosen[n]&&!cache.current.has(files.find(f=>f.name===n)!)).length+' souborů':'Načíst do editoru'}</button>
 <div role="status">{message}</div></details>}
 <div className={s.row}>
 <small>{status||'Automatická záloha v této kartě'}</small>
 {!!history.length&&<select disabled={busy} value="" onChange={e=>{if(confirm('Obnovit tuto verzi ve formuláři?'))apply(history[Number(e.target.value)].data)}}>
 <option value="" disabled>Obnovit verzi</option>
 {history.map((v,i)=><option key={i} value={i}>{v.at} · {v.data.title.slice(0,28)}</option>)}</select>}
 {slug&&[390,1320].map(width=><button type="button" key={width} onClick={()=>window.open('/news/'+encodeURIComponent(slug),'_blank','noopener,popup,width='+width+',height=860')}>Uložená verze · {width===390?'mobil':'PC'}</button>)}
 </div>
 <details><summary>Sdílení a SEO</summary>
 {current.coverImage&&<img alt="" style={{width:'100%',aspectRatio:'1200/630',objectFit:'cover'}} src={current.coverImage}/>}
 <small>KRÁLFILMU.CZ</small><h3>{current.title}</h3><p>{current.summary||excerpt(current.body,155)}</p></details>
 </div>;
}
