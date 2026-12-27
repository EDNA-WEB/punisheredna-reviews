export type Picture = {url:string;alt:string;caption:string;source:string;rights:string;ratio:string;x:number;y:number};
export type Kind = 'text'|'heading'|'quote'|'info'|'photo'|'gallery'|'table'|'chart'|'question'|'rank'|'verdict';
export type Block = {kind:Kind; heading:string; text:string; images:Picture[]};
export const labels:Record<Kind,string>={text:'Text',heading:'Mezititulek',photo:'Fotografie',gallery:'Galerie',quote:'Citace',info:'Infobox',table:'Tabulka',chart:'Graf',question:'Otázka',rank:'Pořadí',verdict:'Verdikt'};
export const blank=(kind:Kind,text='',heading=''):Block=>({kind,text,heading,images:[]});
export const picture=(url:string):Picture=>({url,alt:'',caption:'',source:'',rights:'',ratio:'auto',x:50,y:50});
export const ratios=['auto','16/9','4/3','1/1','2/3'];
const safe=(v:unknown)=>typeof v==='string'?v:'';
const pos=(n:unknown)=>Number.isFinite(n)?Math.min(100,Math.max(0,Number(n))):50;
export function decode(line:string):Block|null {
  if(!line.startsWith('[[kf:') || !line.endsWith(']]'))return null;
  try{
    const b=JSON.parse(line.slice(5,-2));
    if(!b || typeof b.kind!=="string" || !Object.hasOwn(labels,b.kind) || !Array.isArray(b.images))return null;
    const images=b.images.slice(0,40).map((p:Picture)=>({
      url:/^https:\/\//i.test(safe(p.url))?p.url:'',alt:safe(p.alt),caption:safe(p.caption),source:safe(p.source),rights:safe(p.rights),
      ratio:ratios.includes(p.ratio)?p.ratio:'auto',x:pos(p.x),y:pos(p.y)
    }));
    return {kind:b.kind,heading:safe(b.heading),text:safe(b.text),images};
  }catch{return null;}
}
export function splitBlocks(body:string):Block[]{
  const parts:Block[]=[];
  let text:string[]=[];
  function flush(){
    const raw=text.join('\n').replace(/^\n+|\n+$/g,'');
    if(raw) parts.push(blank('text',raw));
    text=[];
  }
  for(const line of body.split('\n')){
    if(line==='[[kf:break]]'){flush();continue;}
    const block=decode(line);
    if(block){flush();parts.push(block);}
    else if(/^## /.test(line)){flush();parts.push(blank('heading',line.slice(3)));}
    else text.push(line);
  }
  flush();
  return parts.length?parts:[blank('text')];
}
export const serialize=(blocks:Block[])=>blocks.map((b,i)=>b.kind==='text'?(blocks[i-1]?.kind==='text'?'[[kf:break]]\n':'')+b.text:b.kind==='heading'?'## '+b.text:'[[kf:'+JSON.stringify(b)+']]').join('\n\n');
export function plainBlocks(text:string) {
  return text.replace(/^\[\[kf:.*\]\]$/gm,line=>{
    const b=decode(line);
    return b?[b.heading,b.text,...b.images.map(p=>p.caption)].join(' '):'';
  });
}
export const templates:Record<string,()=>Block[]>={
  'Žebříček':()=>[blank('text'),...Array.from({length:5},(_,i)=>blank('rank','',String(5-i)+'. '))],
  'Recenze':()=>[blank('info','','O filmu'),blank('text'),blank('heading','Co se povedlo'),blank('text'),blank('verdict','','Verdikt')],
  'Finanční analýza':()=>[blank('text'),blank('table','Trh\tTržby\tZměna\nUSA\t\t\nSvět\t\t','Tržby v kinech'),blank('chart','','Vývoj tržeb'),blank('info','','Metodika a zdroje')],
  'Rozhovor':()=>[blank('text'),blank('question'),blank('text'),blank('quote'),blank('question'),blank('text')],
  'Magazín':()=>[blank('text'),blank('heading'),blank('text'),blank('gallery'),blank('quote'),blank('heading'),blank('text'),blank('info')]
};
export function grid(text:string){return text.split('\n').map(line=>line.split(/\t|;/));}
export function renderBlock(b:Block,escape:(s:string)=>string){
  const h=b.heading?'<strong class="story-label">'+escape(b.heading)+'</strong>':'';
  const text=escape(b.text).replace(/\n/g,'<br>');
  const wrap=(v:string)=>'<div class="story-block story-'+b.kind+'">'+v+'</div>';
  if(b.kind==='photo'||b.kind==='gallery')return wrap(h+'<div class="story-images">'+b.images.map(p=>{
    if(!p.url)return '';
    const crop=p.ratio==='auto'?'':' style="aspect-ratio:'+p.ratio+';object-fit:cover;object-position:'+p.x+'% '+p.y+'%"';
    const caption=[p.caption,p.source&&'Zdroj: '+p.source,p.rights&&'© '+p.rights].filter(Boolean).join(' · ');
    return '<figure><img src="'+escape(p.url)+'" alt="'+escape(p.alt)+'" loading="lazy"'+crop+'>'+(caption?'<figcaption>'+escape(caption)+'</figcaption>':'')+'</figure>';
  }).join('')+'</div>');
  if(b.kind==='table'){
    const [head,...rows]=grid(b.text);
    return wrap(h+'<div class="story-scroll" tabindex="0"><table><thead><tr>'+head.map(c=>'<th scope="col">'+escape(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+escape(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');
  }
  if(b.kind==='chart'){
    const values=grid(b.text).map(([k,v])=>({k,v,n:Number(v?.replace(/\s/g,'').replace(',','.'))})).filter(r=>r.k && r.v && Number.isFinite(r.n));
    const max=values.reduce((m,r)=>Math.max(m,Math.abs(r.n)),0)||1;
    return wrap(h+values.map(r=>'<div class="story-bar"><span>'+escape(r.k)+'</span><b>'+escape(r.v)+'</b><i style="width:'+Math.abs(r.n)/max*100+'%;background:'+(r.n<0?'#b93254':'#7753da')+'"></i></div>').join(''));
  }
  if(b.kind==='quote')return wrap('<blockquote>'+text+(b.heading?'<cite>'+escape(b.heading)+'</cite>':'')+'</blockquote>');
  if(b.kind==='question')return wrap('<h3>'+text+'</h3>');
  return wrap(h+'<p>'+text+'</p>');
}
