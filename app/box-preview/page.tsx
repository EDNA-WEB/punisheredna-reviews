import {redirect} from 'next/navigation';
export default async function Page({searchParams}:{searchParams:Promise<{detail?:string}>}){
 redirect('/box-office'+((await searchParams).detail==='1'?'?detail=1':''));
}