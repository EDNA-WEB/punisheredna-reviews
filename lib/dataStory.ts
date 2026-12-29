export const views={table:'Tabulka',column:'Sloupce',bar:'Pruhy',line:'Křivka',area:'Plocha',combo:'Kombinace',donut:'Prstenec',comparison:'Porovnávací graf',timeline:'Časová osa',waterfall:'Vodopád',metric:'Klíčová čísla',duel:'Dva tituly',trend:'Trend',scenarios:'Scénáře',ranking:'Žebříček',roi:'Návratnost'};
export type View=keyof typeof views;
export type Col={label:string;en?:string;unit?:string;unitEn?:string;currency?:string;scale?:'million'|'billion';percent?:boolean;digits?:number;color?:string;align?:'left'|'center'|'right';highlight?:boolean;sign?:boolean;aggregate?:'sum'|'mean'|'change';difference?:[number,number]};
export type Row=[string,...(number|null)[]];
export type Chart={id:string;view:View;title:string;note?:string;source?:string;legend?:boolean;highlight?:number;columns:Col[];rows:Row[];en?:{title?:string;note?:string;source?:string;labels?:string[]}};
const obj=(x:any)=>x&&typeof x==='object'&&!Array.isArray(x);
const string=(v:any)=>typeof v==='string'&&!!v.trim();
function check(ok:unknown,msg:string){if(!ok)throw Error(msg)}
export function validate(x:any):Chart{
 check(obj(x)&&string(x.id)&&/^[\w-]+$/.test(x.id)&&string(x.view)&&Object.hasOwn(views,x.view),'Vyplňte id (bez mezer) a platný typ view.');
 check(string(x.title)&&Array.isArray(x.columns)&&x.columns.length>=2&&Array.isArray(x.rows)&&x.rows.length,'Doplňte title, alespoň dva sloupce a jeden řádek.');
 check((x.en===undefined||obj(x.en))&&[x.note,x.source,x.en?.title,x.en?.note,x.en?.source].every(v=>v===undefined||typeof v==='string')&&(x.legend===undefined||typeof x.legend==='boolean'),'Chybné překlady, poznámka nebo legenda.');
 if(x.en?.labels!==undefined)check(Array.isArray(x.en.labels)&&x.en.labels.length===x.rows.length&&x.en.labels.every(string),'Anglické popisky musí odpovídat řádkům.');
 if(x.highlight!==undefined)check(Number.isInteger(x.highlight)&&x.highlight>=0&&x.highlight<x.rows.length,'Neplatný zvýrazněný řádek.');
 x.columns.forEach((c:any,i:number)=>{
 const msg='Sloupec '+(i+1)+' · ';
 check(obj(c)&&string(c.label)&&[c.en,c.unit,c.unitEn].every(v=>v===undefined||typeof v==='string'),msg+'chybí název nebo nesprávná jednotka.');
 check([c.highlight,c.sign,c.percent].every(v=>v===undefined||typeof v==='boolean')&&[undefined,'mean','sum','change'].includes(c.aggregate)&&[undefined,'left','center','right'].includes(c.align)&&[undefined,'million','billion'].includes(c.scale),msg+'neplatné formátování.');
 check((c.color===undefined||typeof c.color==='string'&&/^#[a-f0-9]{6}$/i.test(c.color))&&(c.digits===undefined||Number.isInteger(c.digits)&&c.digits>=0&&c.digits<=10),msg+'použijte #RRGGBB a 0 až 10 desetinných míst.');
 check(c.currency===undefined||typeof c.currency==='string'&&/^[A-Z]{3}$/.test(c.currency)&&!c.percent&&!c.difference,msg+'použijte kód měny, například USD.');
 if(c.difference!==undefined)check(Array.isArray(c.difference)&&c.difference.length===2&&c.difference.every((n:any)=>Number.isInteger(n)&&n>0&&n<i),msg+'difference vyžaduje index základu a nové hodnoty vlevo.');
 });
 x.rows.forEach((r:any,i:number)=>{
 check(Array.isArray(r)&&string(r[0])&&r.length===x.columns.length,'Řádek '+(i+1)+' · vyplňte popisek a '+(x.columns.length-1)+' hodnot.');
 r.slice(1).forEach((v:any,j:number)=>check((v===null||Number.isFinite(v))&&(!x.columns[j+1].difference||v===null),'Řádek '+(i+1)+', sloupec '+(j+2)+' · použijte číslo nebo null, pro výpočet vždy null.'));
 });
 if(['donut','waterfall'].includes(x.view))check(x.columns.length===2,'Tento graf vyžaduje jednu číselnou řadu.');
 if(x.view==='donut')check(x.rows.every((r:Row)=>Number(r[1])>=0)&&x.rows.some((r:Row)=>Number(r[1])>0),'Podíly musí být nezáporné a součet kladný.');
 if(x.view==='combo')check(x.columns.length>=3,'Kombinovaný graf potřebuje nejméně dvě řady.');
 if(x.view==='duel'||x.view==='scenarios')check(x.rows.length===(x.view==='duel'?2:3),'Porovnání vyžaduje dva tituly, scénáře tři řádky.');
 return x;
}
export function csv(input:string,view:View,id:string):Chart{
 const src=input.replace(/^\uFEFF/,'').trimEnd().replace(/\r\n?/g,'\n');
 const head=src.split('\n')[0].replace(/"[^"]*"/g,'');
 const sep=head.includes('\t')?'\t':head.includes(';')?';':',';
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 for(let i=0;i<=src.length;i++){
  const c=src[i]??'\n';
  if(quoted){if(c!=='"')field+=c;else if(src[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}
  else if(c===sep||c==='\n'){row.push(field.trim());field='';closed=false;if(c==='\n'){rows.push(row);row=[]}}
  else if(c==='"'&&!field&&!closed)quoted=true;
  else {check(!closed&&c!=='"','Chybná uvozovka v CSV.');field+=c}
 }
 check(!quoted,'Neuzavřené uvozovky CSV.');
 const columns=rows.shift()!.map(label=>({label}));
 return validate({view,id,title:columns[1]?.label,columns,rows:rows.map(r=>r.map((v,i)=>!i?v:!v||v==='null'?null:Number(v.replace(',','.'))))});
}
export function delta(a:number|null,b:number|null){return !a||b==null?null:100*(b-a)/Math.abs(a)}
export function localize(x:Chart,en:boolean){
 const t=en?x.en:undefined;
 const columns=x.columns.map(c=>({...c,label:en&&c.en||c.label,unit:en&&c.unitEn||c.unit}));
 const rows=x.rows.map((r,i)=>{
  const values=r.slice(1) as (number|null)[];
  columns.forEach(({difference:d},j)=>{if(d)values[j-1]=delta(values[d[0]-1],values[d[1]-1])});
  return {label:t?.labels?.[i]||r[0],values,i};
 });
 return {...x,title:t?.title||x.title,source:t?.source??x.source,note:t?.note??x.note,columns,rows};
}
export function format(n:number|null,c:Col,en:boolean){
 if(n==null||!Number.isFinite(n))return '—';
 const scale=c.scale==='million'?1e6:c.scale==='billion'?1e9:1;
 const value=n/scale;
 const digits=c.digits??2;
 const small=value!==0&&Math.abs(value)<0.5*10**(-digits);
 const suffix=scale===1?'':scale===1e6?en?'M':' mil.':en?'B':' mld.';
 const formatter=new Intl.NumberFormat(en?'en-US':'cs-CZ',{
   ...(small?{maximumSignificantDigits:3}:{maximumFractionDigits:digits,minimumFractionDigits:0}),
   ...(c.currency?{style:'currency',currency:c.currency}:{}),
 });
 const parts=formatter.formatToParts(value);
 const number=!en&&c.currency&&suffix?parts.filter(p=>p.type!=='currency').map(p=>p.value).join('').trim()+suffix+' '+c.currency:formatter.format(value)+suffix;
 return number+(c.percent||c.difference?' %':'')+(c.unit?' '+c.unit:'');
}
export function example(view:View,id='sample'):Chart{
 const two=view==='combo'||view==='comparison';
 return {id,view,title:views[view],columns:[{label:'Titul',en:'Title'},{label:'Výsledek',en:'Result',sign:true,percent:['roi','trend','scenarios'].includes(view)},...two?[{label:'Plán',en:'Target'}]:[]],rows:(view==='duel'?['Film A','Film B']:view==='scenarios'?['Pesimistický','Realistický','Optimistický']:['A','B','C']).map((v,i)=>[v,(i===0&&['waterfall','scenarios','roi'].includes(view)?-15:20+i*15),...two?[30+i]:[]])};
}
