import SiteChrome from '@/components/SiteChrome';
import EdHeader from '@/components/ed/EdHeader';
import EdFooter from '@/components/ed/EdFooter';
export const dynamic='force-dynamic';
export default function Layout({children}:{children:React.ReactNode}){
 return <SiteChrome top={<EdHeader en/>} footer={<EdFooter en/>}>{children}</SiteChrome>
}
