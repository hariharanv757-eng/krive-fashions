import {useEffect,useRef,useState} from 'react';
import type {Tr} from '../i18n/translations';
import {setSound} from '../lib/sound';
export const Crest=({size=36,label='KRIVE crest'}:{size?:number;label?:string})=><svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={label} fill="none" stroke="#A88446" strokeWidth="1.6">
  <path d="M7 44V22C7 11 15 7 24 3c9 4 17 8 17 19v22Z" fill="#641423"/><path d="M11 42V23c0-8 6-11 13-15 7 4 13 7 13 15v19" opacity=".6"/>
  <path d="M17 17l3 3 4-6 4 6 3-3-1 7H18Z" fill="#E2C98A" stroke="none"/><text x="24" y="39" textAnchor="middle" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="15" fill="#E2C98A" stroke="none">KF</text></svg>;
type P={w:Tr;isTa:boolean;count:number;bar:number;go:(id:string)=>void;onLang:()=>void;onBag:()=>void;onSearch:()=>void;onRack:()=>void};
export default function Navbar({w,isTa,count,bar,go,onLang,onBag,onSearch,onRack}:P){
  const [snd,set]=useState(false),[pop,setPop]=useState(0),last=useRef(count),bagBtn=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(count>last.current){setPop(p=>p+1);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)bagBtn.current?.animate([{transform:'scale(1)'},{transform:'scale(1.16) rotate(-3deg)'},{transform:'scale(.96) rotate(2deg)'},{transform:'scale(1)'}],{duration:500,easing:'ease-out'})}last.current=count},[count]);
  return <nav className="card fixed inset-x-2 top-2 z-30 flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2">
    <button onClick={()=>go('story')} className="mr-auto flex items-center gap-2"><Crest label={isTa?'KRIVE சின்னம்':'KRIVE crest'}/><span className="serif hidden min-[430px]:inline text-base sm:text-xl font-semibold whitespace-nowrap">KRIVE FASHIONS</span></button>
    {(['story','shop','craft'] as const).map(k=><button key={k} className="btn hidden lg:block" onClick={()=>go(k)}>{w[k]}</button>)}
    <button className="btn hidden lg:block" onClick={onRack}>{w.rack}</button>
    <button className="btn hidden md:block" aria-pressed={snd} onClick={()=>{setSound(!snd);set(!snd)}}>{snd?w.on:w.off}</button>
    <button className="btn !px-3" aria-label={w.search} onClick={onSearch}>⌕</button>
    <button className="btn !px-3" onClick={onLang}>{isTa?'EN':'தமிழ்'}</button>
    <button ref={bagBtn} className="btn dark !px-3" onClick={onBag}>{w.bag} <span key={pop} className={(pop?'bump ':'')+'rounded-full bg-[#641423] px-2 tabular-nums'}>{count}</span></button>
    <div className="absolute bottom-0 left-4 h-px bg-[#A88446]" style={{width:`calc((100% - 2rem) * ${bar/100})`}}/>
  </nav>;
}
