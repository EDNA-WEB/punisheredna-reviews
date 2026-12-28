import Thread from '@/app/diskusie/[id]/page';
export default function Detail(props:{params:Promise<{id:string}>}){
 return <div className="kf-w"><Thread {...props}/></div>
}
