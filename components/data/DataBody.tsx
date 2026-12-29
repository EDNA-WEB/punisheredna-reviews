'use client';
import {useEffect,useRef,useState,memo} from 'react';
import {createPortal} from 'react-dom';
import Figure from './Figure';
import {validate} from '@/lib/dataStory';

const Body=memo(function Body({html,className,id,inner}:{html:string;className?:string;id?:string;inner:React.RefObject<HTMLDivElement|null>}){
 return <div ref={inner} id={id} className={className} dangerouslySetInnerHTML={{__html:html}}/>;
});
export default function DataBody({html,en=false,...props}:{html:string;en?:boolean;className?:string;id?:string}){
 const ref=useRef<HTMLDivElement>(null);
 const [nodes,set]=useState<HTMLElement[]>([]);
 useEffect(()=>{set(Array.from(ref.current?.querySelectorAll<HTMLElement>('[data-kf-chart]')||[]))},[html]);
 return <><Body {...props} html={html} inner={ref}/>{nodes.map((node,i)=>{
 try{const x=validate(JSON.parse(node.dataset.kfChart!));return createPortal(<Figure chart={x} en={en}/>,node,String(i))}catch{return null}
 })}</>
}
