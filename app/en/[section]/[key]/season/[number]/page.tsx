import Page from '@/app/movie/[slug]/sezona/[number]/page';
import {notFound} from 'next/navigation';
export const metadata={title:'Season',robots:{index:false}};
export default async function Detail({params}:{params:Promise<{section:string;key:string;number:string;}>}) {
 const p=await params;
 if(p.section!=='movie'||!/^\d{1,5}$/.test(p.number))notFound();
 return <div className="kf-w"><Page params={Promise.resolve({...p,slug:p.key})}/></div>;
}
