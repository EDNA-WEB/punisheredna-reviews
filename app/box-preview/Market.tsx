'use client';
import {createContext,useContext} from 'react';
import type {history} from './history';
export type Weeks=typeof history;
export const Market=createContext<{history:Weeks;en:boolean}>({history:[],en:false});
export function useMarket(){return useContext(Market)}

export function moneyFormat(en:boolean){
 return (v:number|null)=>{
  if(v==null)return '—';
  const big=Math.abs(v)>=1e9;
  const amount=(v/(big?1e9:1e6)).toLocaleString(en?'en-US':'cs-CZ',{maximumFractionDigits:2});
  return en?'$'+amount+(big?'B':'M'):amount+(big?' mld. $':' mil. $');
 };
}
