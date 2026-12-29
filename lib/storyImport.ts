import {validate} from './dataStory';
import {dataIndex} from './dataEdition';
import {blank,labels,picture,ratios,serialize,type Block} from './editorBlocks';
import {excerpt} from './markdown';
export type Story={title:string;summary:string;body:string;tags:string[];coverImage:string;movieId:string};
const str=(v:unknown)=>typeof v==='string'?v.trim():'';
function markdown(raw:string){
 const meta:Record<string,string>={};
 let body=raw.replace(/^---\n([\s\S]*?)\n---(?:\n|$)/,(_,head:string)=>{
   for(const line of head.split('\n')){
     const i=line.indexOf(':');
     if(i>0)meta[line.slice(0,i).trim()]=line.slice(i+1).trim();
   }
   return '';
 }).trim();
 if(!meta.title)body=body.replace(/^# (.+)(?:\n|$)/,(_,title)=>{meta.title=title;return ''});
 const blocks=body.split(/^(\[\[kf:.*\]\]|!\[[^\n\]]*\]\([^)\n]+\)(?: *\|.*)?)$/gm).flatMap(part=>{
   if(part==='[[kf:break]]'||!part.trim())return [];
   if(part.startsWith('[[kf:'))return [JSON.parse(part.slice(5,-2))];
   const m=part.match(/^!\[([^\]]*)\]\(([^)]+)\)(?: *\|(.*))?$/);
   if(!m)return [blank('text',part.trim())];
   const [caption,source,rights]=(m[3]||'').split('|').map(str);
   return [{...blank('photo'),images:[{url:m[2],alt:m[1],caption,source,rights}]}];
 });
 return {...meta,blocks};
}
export function parseStory(raw:string,resolve:(name:string)=>string=name=>{throw Error('Chybí obrázek '+name)}):Story{
 if(!raw.trim()||raw.length>1500000)throw Error('Prázdný nebo příliš velký článek.');
 const input=raw.trim().replace(/\r\n?/g,'\n');
 const data=input.startsWith('{')?JSON.parse(input):markdown(input);
 const title=str(data.title);
 if(!title)throw Error('Doplňte title nebo nadpis #.');
 const media=(v:unknown)=>{
   const url=str(v);
   if(/^https:\/\/[^\s"'<>()]+$/i.test(url)&&new URL(url).hostname)return url;
   if(/^[^/\\:]+\.(?:png|webp|jpe?g|avif|gif)$/i.test(url))return resolve(url);
   throw Error('Neplatný obrázek '+url.slice(0,90));
 };
 const list=data.blocks??markdown(str(data.body)).blocks;
 if(!Array.isArray(list)||!list.length||list.length>500)throw Error('Je potřeba 1 až 500 bloků.');
 const blocks:Block[]=list.map((b,index)=>{
   if(b?.kind==="data"){try{return blank("data",JSON.stringify(validate(b.data??JSON.parse(b.text))))}catch(e){throw Error("Blok "+(index+1)+" · "+(e as Error).message)}}
   if(typeof b?.kind!=='string'||!Object.hasOwn(labels,b.kind))throw Error('Neznámý typ bloku.');
   if(b.images!==undefined&&(!Array.isArray(b.images)||b.images.length>40))throw Error('Neplatná galerie.');
   const images=(b.images||[]).map((p:any)=>{
     const url=media(typeof p==='string'?p:p.url);
     return {...picture(url),alt:str(p.alt),caption:str(p.caption),source:url.startsWith('https://image.tmdb.org/')?'TMDB':str(p.source),rights:url.startsWith('https://image.tmdb.org/')&&url!==p.url?'':str(p.rights),
       ratio:ratios.includes(p.ratio)?p.ratio:['film','podium'].includes(b.kind)?'2/3':b.kind==='photo'?'auto':'16/9',
       x:Number.isFinite(p.x)?Math.min(100,Math.max(0,p.x)):50,y:Number.isFinite(p.y)?Math.min(100,Math.max(0,p.y)):50};
   });
   const text=str(b.text).replace(/(!\[[^\]]*\]\()([^)]+)\)/g,(_,start,url)=>start+media(url)+')');
   return {...blank(b.kind,text,str(b.heading)),images};
 });
 const body=serialize(blocks);dataIndex(body);
 if(!body.trim())throw Error('Chybí obsah.');
 const tags=(Array.isArray(data.tags)?data.tags:str(data.tags).split(',')).map(str).filter(Boolean);
 return {title,body,summary:str(data.summary)||excerpt(body,155),tags:Array.from(new Set<string>(tags)),movieId:str(data.movieId),
   coverImage:data.coverImage?media(data.coverImage):blocks.find(b=>b.images.length)?.images[0].url||''};
}
