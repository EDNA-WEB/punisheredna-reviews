import Watchlist from '@/app/watchlist/page';
import Notes from '@/app/poznamky/page';
import NewsArchive from '@/components/kf/NewsArchive';
import DiscussionArchive from '@/components/kf/DiscussionArchive';
import AuthCard from '@/components/email/AuthCard';
import ForgotPasswordEmailForm from '@/components/email/ForgotPasswordEmailForm';
import ResendVerificationButton from '@/components/email/ResendVerificationButton';
import AuthLayout from '@/components/kf/AuthLayout';
import LoginForm from '@/components/kf/LoginForm';
import RegisterForm from '@/components/kf/RegisterForm';
import BoxOfficeCompareTool from '@/components/BoxOfficeCompareTool';
import {Suspense} from 'react';
import Premieres from '@/components/kf/Premieres';
import TrailerArchive from '@/components/kf/TrailerArchive';
import RankingArchive from '@/components/kf/RankingArchive';
import BoxOfficeArchive from '@/components/kf/BoxOfficeArchive';
import Catalogue from '@/components/kf/Catalogue';
import s from '../edition.module.css';
import Browse,{labels} from '../Browse';
type Props={params:Promise<{section:string}>;searchParams:Promise<Record<string,string|undefined>>};
export async function generateMetadata({params,searchParams}:Props){
 const {section}=await params,{page,q}=await searchParams;
 return {title:labels[section],description:'Explore '+labels[section]+' on KrálFilmu.',robots:q||['watchlist','notes','login','register','reset','verify'].includes(section)?{index:false}:undefined,alternates:{canonical:'/en/'+section+(page&&Number(page)>1?'?page='+Number(page):'')}};
}
export default async function Listing({params,searchParams}:Props){
 const sp=await searchParams,{section}=await params;
 if(section==='discussions')return <DiscussionArchive en searchParams={searchParams}/>;
 if(section==='reset')return <AuthCard icon="lock" title="Forgot your password?"><ForgotPasswordEmailForm en/></AuthCard>;
 if(section==='verify')return <AuthCard icon="mail" title="Check your email"><p>Use the link in your email to confirm your account before signing in. Check your spam folder if the email has not arrived.</p>{typeof sp.n==='string'&&sp.n&&<ResendVerificationButton nickname={sp.n.slice(0,60)}/>}<a href="/en/login">Back to sign in</a></AuthCard>;
 if(section==='login'||section==='register')return <AuthLayout en tab={section}><Suspense fallback={null}>{section==='login'?<LoginForm en/>:<RegisterForm en/>}</Suspense></AuthLayout>;
 if(section==='compare')return <div className="kf-w pt-8"><a href="/en/box-office">← Back to Box Office</a><h1 className="font-display font-extrabold text-3xl text-ink mb-2">Compare movies</h1><p className="text-muted mb-8">Choose two titles to compare their financial performance, adjusted for inflation.</p><BoxOfficeCompareTool en/></div>;
 if(section==='movies'||section==='tv')return <Catalogue kind={section==='tv'?'Seriál':'Film'} base={'/en/'+section} sp={sp}/>;
 const {q,page}=sp;
 if(section==='watchlist'||section==='notes')return <div className="kf-w">{section==='notes'?<Notes/>:<Watchlist/>}</div>;
 if(section==='cinema'||section==='streaming')return <Premieres en kind={section==='cinema'?'kino':'vod'} mode={sp.year&&!sp.month?'year':'month'} sp={sp}/>;
 if(section==='trailers')return <TrailerArchive en searchParams={searchParams}/>;
 if(section==='rankings')return <RankingArchive en searchParams={searchParams}/>;
 if(section==='box-office')return <BoxOfficeArchive en searchParams={searchParams}/>;
 if(section==='news')return <NewsArchive en searchParams={searchParams}/>;
 return <div className={s.wrap}><div className={s.inner}><Browse section={section} q={typeof q==='string'?q:''} page={page}/></div></div>;
}
