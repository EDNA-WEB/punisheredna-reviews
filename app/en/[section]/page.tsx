import Catalogue from '@/components/kf/Catalogue';
import s from '../edition.module.css';
import Browse,{labels} from '../Browse';
type Props={params:Promise<{section:string}>;searchParams:Promise<{page?:string;q?:string}>};
export async function generateMetadata({params,searchParams}:Props){
 const {section}=await params,{page,q}=await searchParams;
 return {title:labels[section],description:'Explore '+labels[section]+' on KrálFilmu.',robots:q?{index:false}:undefined,alternates:{canonical:'/en/'+section+(page&&Number(page)>1?'?page='+Number(page):'')}};
}
export default async function Listing({params,searchParams}:Props){
 const sp=await searchParams,{section}=await params;
 if(section==='movies'||section==='tv')return <Catalogue kind={section==='tv'?'Seriál':'Film'} base={'/en/'+section} sp={sp}/>;
 const {q,page}=sp;
 if(section==='news'||section==='trailers')return <Browse section={section} q={typeof q==='string'?q:''} page={page}/>;
 return <div className={s.wrap}><div className={s.inner}><Browse section={section} q={typeof q==='string'?q:''} page={page}/></div></div>;
}
