import InfoPage from '@/components/kf/InfoPage';
import PublicContactForm from '@/components/PublicContactForm';
export const metadata={title:'Publisher and contact',alternates:{canonical:'/en/contact'}};
export default function Contact(){
 return <InfoPage en doc="provozovatel" title="Publisher and contact" intro={['KrálFilmu.cz is a movie and television news website run by the KrálFilmu editorial team.']} sections={[{id:'contact',title:'Contact us',body:<><p>You can report content, request information about your data, ask the editorial team a question or contact us on behalf of an authority without signing in. We reply in English, Czech and Slovak.</p><div className="kf-info-form"><PublicContactForm en/></div></>}]}/>;
}
