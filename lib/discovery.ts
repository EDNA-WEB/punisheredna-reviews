import {sharpImage} from './imageQuality';

export function discoverImage(url:string|null){
 if(!url||!url.startsWith('https://'))return undefined;
 return url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/|punisheredna\/)/,'$1c_fill,g_auto,w_1280,h_720,f_jpg,q_auto/')
   .replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//,'$1w1280/');
}

export function coverSet(url:string|null){
 if(!url||!/^https:\/\/(res\.cloudinary\.com|image\.tmdb\.org)\//.test(url))return undefined;
 const widths=url.includes('image.tmdb.org')?[780,1280]:[480,768,1024,1440,1920];
 const variants=widths.map(width=>sharpImage(url,width/2));
 if(new Set(variants).size!==widths.length)return undefined;
 return variants.map((src,i)=>src+' '+widths[i]+'w').join(', ');
}
export function qualityWarnings(width:number,height:number){
 const warnings:string[]=[];
 if(width<1200||width*height<=300000)warnings.push('Titulní fotka má '+width+' × '+height+' px. Pro Discover vyberte kvalitní snímek široký alespoň 1200 px.');
 if(height&&Math.abs(width/height-16/9)>.24)warnings.push('Zkontrolujte ořez titulní fotografie na 16 : 9. Důležité části mohou být mimo záběr.');
 return warnings;
}
