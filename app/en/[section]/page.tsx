import Browse,{labels} from '../Browse';
type Props={params:Promise<{section:string}>;searchParams:Promise<{page?:string;q?:string}>};
export async function generateMetadata({params,searchParams}:Props){
 const {section}=await params,{page,q}=await searchParams;
 return {title:labels[section],description:'Explore '+labels[section]+' on KrálFilmu.',robots:q?{index:false}:undefined,alternates:{canonical:'/en/'+section+(page&&Number(page)>1?'?page='+Number(page):'')}};
}
export default async function Listing({params,searchParams}:Props){
 const {q,page}=await searchParams;
 return <Browse section={(await params).section} q={typeof q==='string'?q:''} page={page}/>;
}
