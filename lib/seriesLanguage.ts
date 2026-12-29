export function usableName(value:unknown){
 if(typeof value!=='string')return '';
 const v=value.normalize('NFC').trim();
 return v&&/[^\p{Script=Latin}\p{M}\p{N}\p{P}\p{Z}\p{S}\s]/u.test(v)?'':v;
}
export function localTitle(cs:unknown,en:unknown,original?:string,lang?:string){
 const a=usableName(cs),b=usableName(en);
 if(a&&(!original||a!==original||lang==='cs'||lang==='en'||a===b))return a;
 return b;
}
export function episodeName(cs:unknown,en:unknown,n:number){
 const a=usableName(cs),b=usableName(en);
 const placeholder=/^(epizoda|episode|díl|část)\s*#?\d+$/i;
 if(a&&!placeholder.test(a))return a;
 return b&&!placeholder.test(b)?b:'Epizoda '+n;
}
