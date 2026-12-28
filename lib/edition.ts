import {slugify} from './slugify';
import {parseStory} from './storyImport';
export const emptyEnglish={title:'',body:'',summary:'',slug:'',seoTitle:'',description:'',live:false};
export type English=typeof emptyEnglish;
export function english(input:any,draft:boolean,resolve?:(name:string)=>string):English|undefined{
 if(input==null)return;
 if(typeof input!=='object'||Array.isArray(input))throw Error('Invalid English edition');
 const text=(x:unknown)=>typeof x==='string'?x.trim():'';
 const parsed=input.blocks?parseStory(JSON.stringify(input),resolve):input;
 const title=text(parsed.title),body=text(parsed.body),summary=text(parsed.summary);
 const slug=slugify(text(input.slug)||title).slice(0,120);
 const live=!draft&&input.live===true;
 if(live&&(!slug||!title||!summary||!body))throw Error('Complete English title, slug, summary and article before publishing.');
 if(body.length>1000000||title.length>300)throw Error('English edition too long');
 return {title,body,summary,slug,live,seoTitle:text(input.seoTitle),description:text(input.description)};
}
export function splitStory(raw:string,resolve?:(name:string)=>string){
 const data=raw.trim().startsWith('{')?JSON.parse(raw):null;
 return {story:parseStory(data?.cs?JSON.stringify(data.cs):raw,resolve),en:english(data?.en,true,resolve)};
}
