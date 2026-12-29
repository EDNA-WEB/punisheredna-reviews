import BoxOffice from '../box-preview/BoxOffice';
export const dynamic='force-dynamic';
export const metadata={title:'Box Office'};
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string;detail?:string}>}){
 const {tab,detail}=await searchParams;
 return <BoxOffice tab={tab} detail={detail}/>;
}