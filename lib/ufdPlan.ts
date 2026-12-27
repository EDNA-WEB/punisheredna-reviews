import ExcelJS from 'exceljs';
import { createHash } from 'node:crypto';
import plan from './cinema2027.json';
import { slugify } from './slugify';
import { prisma } from './prisma';
import { syncOne } from './cinema2027';

export async function parsePlan(bytes:ArrayBuffer) {
  const book=new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const sheet=book.getWorksheet('BUDE');
  if(!sheet || !sheet.getCell('B3').text.includes('premiéry') || !sheet.getCell('E3').text.includes('originální')) throw Error('Unrecognized UFD layout');
  const results=[];
  for(let n=4;n<=sheet.rowCount;n++){
    const row=sheet.getRow(n);
    const cell=(i:number)=>row.getCell(i);
    const date=cell(2).value;
    if(!(date instanceof Date) || !String(cell(3).text || '').trim()) continue;
    const original=String(cell(5).text || '').trim().replace('Childern of','Children of').replace(/^(.+), The(.*)$/,'The $1$2').replace(/^(.+), Der$/,'Der $1');
    const title=String(cell(6).text || '').trim() || original;
    const distributor=String(cell(3).text || '').trim();
    if(!original || /event film$/i.test(original) || /^(untitled|nov[áý] (slovensko-)?česk|nový film )/i.test(original) ||
        /živě|dejvické divadlo/i.test(cell(14).text)) continue;
    const imdb=cell(5).hyperlink?.match(/tt\d+/)?.[0] || '';
    const base=plan.find(p=>!p.slot && ((imdb && p.imdb===imdb) ||
      (p.original===original && p.distributor===distributor && date.getUTCFullYear()===2027)));
    const hash=createHash('sha256').update(imdb || slugify(original)+'|'+distributor).digest('hex');
    const key=base?.key ?? (1000+parseInt(hash.slice(0,12),16));
    results.push({key,original,title,distributor,imdb:imdb || base?.imdb || '',date:date.toISOString().slice(0,10),
      cancelled:!!cell(5).font?.strike});
  }
  if(results.length<15) throw Error('Incomplete UFD workbook');
  return results;
}

export async function fetchPlan(){
  const url='https://ufd.cz/plan-premier';
  const get=async (path:string)=>{
    const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(8000),redirect:'error'});
    if(!r.ok) throw Error('UFD HTTP '+r.status);
    return r;
  };
  const page=await (await get(url)).text();
  const link=page.match(/href="((?:https:\/\/ufd.cz)?\/files\/article\/\d+\/[\w.-]+\.xlsx)"/i)?.[1];
  if(!link) throw Error('No current UFD plan');
  const bytes=await (await get(new URL(link,url).href)).arrayBuffer();
  if(bytes.byteLength>5000000) throw Error('Unexpected UFD size');
  return parsePlan(bytes);
}

export async function updatePremieres(){
  const deadline=Date.now()+39000;
  const today=new Date().toISOString().slice(0,10);
  const entries=(await fetchPlan()).filter(e=>e.date>=today && e.date<=new Date(Date.now()+366*86400000).toISOString().slice(0,10));
  if(!entries.length) throw Error('No upcoming UFD dates');
  const active=entries.filter(e=>!e.cancelled);
  const reserved=new Set(active.map(e=>e.key));
  const records=await prisma.moviePremiereDate.findMany({
    where:{type:'KINO',country:'CZ',releaseDate:{gte:new Date(today)}},
    select:{id:true,releaseDate:true,movie:{select:{title:true,originalTitle:true}}}
  });
  const changed=active.filter(e=>{
    const same=records.find(r=>r.id==='ufd27-'+e.key);
    if(same) return same.releaseDate.toISOString().slice(0,10)!==e.date;
    return !records.some(r=>r.releaseDate.toISOString().slice(0,10)===e.date &&
      [r.movie.title,r.movie.originalTitle].some(t=>t && [e.original,e.title].some(v=>slugify(t)===slugify(v))));
  });
  let processed=0,failed=0,cancelled=0;
  // Only an explicit strike-out can withdraw an imported future date.
  // Never delete a profile, an editorial date or the old date of a failed move.
  for(const entry of entries.filter(e=>e.cancelled && !reserved.has(e.key))){
    const old=records.find(r=>r.id==='ufd27-'+entry.key && r.releaseDate.toISOString().slice(0,10)===entry.date);
    if(old) cancelled+=(await prisma.moviePremiereDate.deleteMany({where:{id:old.id,releaseDate:old.releaseDate,country:'CZ',type:'KINO'}})).count;
  }
  for(const entry of changed){
    if(Date.now()>deadline || processed>=30) break;
    try{ await syncOne(entry); processed++; }
    catch(error){ failed++; console.error('[UFD]',entry.key,error); }
  }
  if(failed && !processed) throw Error('UFD update failed');
  return {checked:active.length,processed,cancelled,pending:changed.length-processed};
}
