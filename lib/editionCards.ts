import type {EdHomeData,EdStory} from '@/components/ed/EdHome';
export type EnglishCard={cs:string;slug:string;title:string;summary:string;body?:string};
export function localizeStories(base:EdHomeData,cards:EnglishCard[]){
 const entries=new Map(cards.map(item=>['/news/'+item.cs,item]));
 function card<T extends {href:string;title:string}>(item:T){
   const translation=entries.get(item.href);
   return translation?{...item,title:translation.title,href:'/en/news/'+translation.slug}:{...item,title:item.title+' (CS)'};
 }
 const story=(item:EdStory)=>{
   const at=item.at?new Date(item.at):null;
   return {...card(item),kicker:entries.has(item.href)?'News':'Czech edition',dek:entries.get(item.href)?.summary||null,
     date:at?at.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Prague'}):item.date};
 };
 const available=(item:{href:string})=>entries.has(item.href);
 const items=[...(base.lead?[base.lead]:[]),...base.feed].filter(available);
 return {...base,lead:items.length?story(items[0]):null,feed:items.slice(1).map(story),stories:base.stories.filter(available).map(story),popularDay:base.popularDay?.filter(available).map(card),popularMonth:base.popularMonth?.filter(available).map(card),popular:base.popular.filter(available).map(card)};
}
