import {notFound} from 'next/navigation';
import {audienceOwner} from '@/lib/audienceReport';
import Audience from '@/components/admin/Audience';
export const dynamic='force-dynamic';
export default async function Analytics({searchParams}:{searchParams:Promise<{article?:string}>}){
 if(!await audienceOwner())notFound();
 return <div className="admin-page"><Audience initial={(await searchParams).article||''}/></div>;
}
