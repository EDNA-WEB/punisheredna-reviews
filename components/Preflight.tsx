import {qualityWarnings} from '@/lib/discovery';
import {splitBlocks,grid} from '@/lib/editorBlocks';

export async function inspectArticle(title:string,summary:string,body:string,html:string,cover:string,id=''){
 const notes:string[]=[];
 if(title.length>70||title.length<15)notes.push('SEO · zkontrolujte délku titulku.');
 if(summary.length<60||summary.length>160)notes.push('SEO · doporučená délka perexu je 60–160 znaků.');
 if(!cover)notes.push('Chybí titulní fotografie.');
 if(!body.trim())notes.push('Chybí obsah článku.');
 for(const b of splitBlocks(body)){
   if(['photo','gallery','wide','compare','film','podium'].includes(b.kind)){
     if(b.kind==='compare'&&b.images.length!==2)notes.push('Porovnání vyžaduje dvě fotografie.');
     if(b.kind==='podium'&&(b.images.length!==3||grid(b.text).length!==3))notes.push('TOP 3 vyžaduje tři řádky a tři fotografie.');
     if(!b.images.length||b.images.some(p=>!p.url))notes.push('Prázdná fotografie nebo galerie.');
     if(b.images.some(p=>!p.source&&!p.rights))notes.push('U fotografie chybí zdroj i autor.');
   }else if(!b.text.trim())notes.push('Prázdný blok.');
   const rows=grid(b.text);
   if(b.kind==='table'&&(rows.length<2||rows.some(r=>r.length!==rows[0].length)))notes.push('Tabulka nemá data nebo se liší počty sloupců.');
   if(b.kind==='chart'&&rows.some(([k,v,...rest])=>rest.length||!k||!v?.trim()||!Number.isFinite(Number(v.replace(/\s/g,'').replace(',','.')))))notes.push('Graf potřebuje na každém řádku název a číslo.');
 }
 const doc=new DOMParser().parseFromString(html,'text/html');
 const words=doc.body.textContent||'';
 if(/\b([\p{L}]{3,})\s+\1\b/iu.test(words))notes.push('Možný překlep · opakované slovo.');
 if(/\s+[,!?]|[!?]{3,}/.test(words))notes.push('Zkontrolujte mezery a interpunkci.');
 const pics=[...doc.images];
 if(pics.some(i=>!i.alt.trim()))notes.push('Doplňte alternativní text fotografie.');
 const urls=pics.map(i=>i.src);
 if(new Set(urls).size<urls.length)notes.push('Opakovaná fotografie v článku.');
 const paragraphs=Array.from(doc.querySelectorAll('p'),p=>p.textContent.trim()).filter(v=>v.length>65);
 if(new Set(paragraphs).size<paragraphs.length)notes.push('Opakovaný odstavec.');
 if(!Array.from(doc.links).some(a=>a.protocol==='https:'&&a.origin!==location.origin))notes.push('Chybí odkaz na externí zdroj. U převzatých informací doplňte původní zdroj.');
 if(pics.some(i=>!i.closest('figure')&&!i.src.includes('image.tmdb.org')))notes.push('Zkontrolujte zdroj a práva u fotografií v Markdownu.');
 const jobs:Array<()=>Promise<void>>=[async()=>{
   try{
    const r=await fetch('/api/admin/news/upload-image?'+new URLSearchParams({title,id}),{signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error();
    if((await r.json()).duplicate)notes.push('Článek se stejným titulkem už existuje.');
   }catch{notes.push('Duplicitu titulku nelze ověřit.')}
 }];
 for(const url of new Set([...urls,cover].filter(Boolean)))jobs.push(()=>new Promise<void>(done=>{
   const image=new Image();
   const timer=setTimeout(()=>{image.onload=image.onerror=null;notes.push('Obrázek neověřen · '+url.slice(-70));done()},6000);
   image.onload=()=>{clearTimeout(timer);if(url===cover)notes.push(...qualityWarnings(image.naturalWidth,image.naturalHeight));done()};
   image.onerror=()=>{clearTimeout(timer);notes.push('Obrázek nelze načíst · '+url.slice(-70));done()};
   image.src=url;
 }));
 for(const url of new Set(Array.from(doc.links,a=>a.href)))jobs.push(async()=>{
   try{
    const u=new URL(url);
    if(u.protocol!=='https:'||u.origin===location.origin&&/^\/(api|admin|auth)(\/|$)/.test(u.pathname))throw Error();
    const r=await fetch(url,{method:'HEAD',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)});
    if([404,410].includes(r.status))notes.push('Nefunkční odkaz · '+url);
    else if(!r.ok)throw Error();
   }catch{notes.push('Odkaz nelze ověřit · '+url)}
 });
 await Promise.all(Array.from({length:6},async()=>{while(jobs.length)await jobs.shift()?.()}));
 return [...new Set(notes)];
}
