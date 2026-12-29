import {validate,type Chart} from './dataStory';
import {decode} from './editorBlocks';
export function dataIndex(body:string){
 const map=new Map<string,Chart>();
 for(const line of body.split('\n')){
  const b=decode(line);
  if(b?.kind!=='data')continue;
  const x=validate(JSON.parse(b.text));
  if(map.has(x.id))throw Error('Duplicitní ID datového bloku '+x.id);
  map.set(x.id,x);
 }
 return map;
}
export function linked(cs:string,en:string,strict=false){
 if(!en.includes('"kind":"data"'))return en;
 try{
  const shared=dataIndex(cs);
  dataIndex(en);
  return en.split('\n').map(line=>{
   const b=decode(line);
   if(b?.kind!=='data')return line;
   const x=validate(JSON.parse(b.text)),original=shared.get(x.id);
   if(!original){if(strict)throw Error('Chybí český datový blok '+x.id);return line}
   return '[[kf:'+JSON.stringify({...b,text:JSON.stringify(original)})+']]';
  }).join('\n');
 }catch(e){if(strict)throw e;return en}
}
