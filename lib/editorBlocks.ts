import {validate} from './dataStory';
export type Picture = {url:string;alt:string;caption:string;source:string;rights:string;ratio:string;x:number;y:number};
export type Kind = 'data'|'text'|'heading'|'quote'|'info'|'photo'|'gallery'|'table'|'chart'|'question'|'rank'|'verdict'|'film'|'podium'|'wide'|'compare'|'columns'|'metric'|'timeline'|'pros';
export type Block = {kind:Kind; heading:string; text:string; images:Picture[]};
export const labels:Record<Kind,string>={data:'Datová analýza',text:'Text',heading:'Mezititulek',photo:'Fotografie',gallery:'Galerie',quote:'Citace',info:'Infobox',table:'Tabulka',chart:'Graf',question:'Otázka',rank:'Pořadí',verdict:'Verdikt',film:'Filmová karta',podium:'TOP 3',wide:'Široká fotografie',compare:'Porovnání',columns:'Dva sloupce',metric:'Velké číslo',timeline:'Časová osa',pros:'Plusy a mínusy'};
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
    if(b?.kind==='data'){try{return validate(JSON.parse(b.text)).title}catch{return ''}}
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
  if(b.kind==='data'){
    try{const x=validate(JSON.parse(b.text));return '<div data-kf-chart="'+escape(JSON.stringify(x))+'"></div>'}catch{return ''}
  }
  const h=b.heading?'<strong class="story-label">'+escape(b.heading)+'</strong>':'';
  const text=escape(b.text).replace(/\n/g,'<br>');
  const wrap=(v:string)=>'<div class="story-block story-'+b.kind+'">'+v+'</div>';
  const photo=(p:Picture|undefined)=>{
    if(!p)return '';
    if(!p.url)return '';
    const crop=p.ratio==='auto'?'':' style="aspect-ratio:'+p.ratio+';object-fit:cover;object-position:'+p.x+'% '+p.y+'%"';
    const caption=[p.caption,p.source&&'Zdroj: '+p.source,p.rights&&'© '+p.rights].filter(Boolean).join(' · ');
    return '<figure><img src="'+escape(p.url)+'" alt="'+escape(p.alt)+'" loading="lazy"'+crop+'>'+(caption?'<figcaption>'+escape(caption)+'</figcaption>':'')+'</figure>';
  };
  if(['wide','photo','gallery','compare'].includes(b.kind))return wrap(h+'<div class="story-images">'+b.images.map(photo).join('')+'</div>');
  if(b.kind==='film'||b.kind==='podium'){
    const cards=grid(b.text).slice(0,b.kind==='film'?1:3).map(([title='',director='',rating='',href='',rank=''],i)=>{
      const stars=Math.max(0,Math.min(5,Math.round(Number(rating)||0)));
      const link=/^\/(?!\/)[a-z0-9_/-]+$/i.test(href)?'<a href="'+escape(href)+'">'+escape(title)+'</a>':escape(title);
      return '<div class="story-filmcard">'+photo(b.images[i])+'<div><small>#'+escape(rank||String(i+1))+'</small><h3>'+link+'</h3><span aria-label="'+stars+' z 5">'+ '★'.repeat(stars)+'☆'.repeat(5-stars)+'</span><p>'+escape(director)+'</p></div></div>';
    });
    return wrap(h+'<div class="story-cards">'+cards.join('')+'</div>');
  }
  if(b.kind==='columns'||b.kind==='pros'){
    return wrap(h+'<div class="story-pair">'+b.text.split(/\n---\n/).map((part,i)=>'<div>'+(b.kind==='pros'?'<b>'+(i?'− Mínusy':'+ Plusy')+'</b>':'')+'<p>'+escape(part).replace(/\n/g,'<br>')+'</p></div>').join('')+'</div>');
  }
  if(b.kind==='timeline')return wrap(h+grid(b.text).map(([date,...parts])=>'<p><b>'+escape(date)+'</b> '+escape(parts.join(' · '))+'</p>').join(''));
  if(b.kind==='metric')return wrap('<strong>'+text+'</strong>'+h);
  if(b.kind==='table'){
    const [head,...rows]=grid(b.text);
    return wrap(h+'<div class="story-scroll" tabindex="0"><table><thead><tr>'+head.map(c=>'<th scope="col">'+escape(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+escape(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');
  }
  if(b.kind==='chart'){
    const values=grid(b.text).map(([k,v])=>({k,v,n:Number(v?.replace(/\s/g,'').replace(',','.'))})).filter(r=>r.k && r.v && Number.isFinite(r.n));
    const max=values.reduce((m,r)=>Math.max(m,Math.abs(r.n)),0)||1;
    return wrap(h+'<label class="story-switch"><input type="checkbox"> Zobrazit jen hodnoty</label>'+values.map(r=>'<div class="story-bar"><span>'+escape(r.k)+'</span><b>'+escape(r.v)+'</b><i style="width:'+Math.abs(r.n)/max*100+'%;background:'+(r.n<0?'#b93254':'#7753da')+'"></i></div>').join(''));
  }
  if(b.kind==='quote')return wrap('<blockquote>'+text+(b.heading?'<cite>'+escape(b.heading)+'</cite>':'')+'</blockquote>');
  if(b.kind==='question')return wrap('<h3>'+text+'</h3>');
  return wrap(h+'<p>'+text+'</p>');
}
