import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {redirect} from 'next/navigation';
import ThreadForm from '@/components/ThreadForm';
export default async function NewTopic(){
 if(!await getServerSession(authOptions))redirect('/en/login?callbackUrl=/en/discussions/new');
 return <div className="kf-w pt-8"><h1 className="font-display font-extrabold text-3xl text-ink mb-8">New topic</h1><ThreadForm en/></div>;
}
