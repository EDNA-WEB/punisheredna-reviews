import Page from '@/app/movie/[slug]/sezona/[number]/epizoda/[epNumber]/page';
import {notFound} from 'next/navigation';
export const metadata={title:'Episode',robots:{index:false}};
export default async function Detail({params}:{params:Promise<{section:string;key:string;number:string;epNumber:string}>}) {
 const p=await params;
 if(p.section!=='movie'||!/^\d{1,5}$/.test(p.number)||!/^\d{1,5}$/.test(p.epNumber))notFound();
 return <div className="kf-w"><Page params={Promise.resolve({...p,slug:p.key})}/></div>;
}
