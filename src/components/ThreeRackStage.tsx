import {useEffect,useRef,useState} from 'react';
import {rupee,type Saree} from '../data/sarees';
import type {Tr} from '../i18n/translations';
import {createRack} from '../lib/rack3d/rack';
import {play} from '../lib/sound';
import Photo from './Photo';
type P={w:Tr;isTa:boolean;list:Saree[];blocked:boolean;onOpen:(s:Saree)=>void;onAdd:(s:Saree)=>void};
export default function ThreeRackStage({w,isTa,list,blocked,onOpen,onAdd}:P){
  const host=useRef<HTMLDivElement>(null),api=useRef<ReturnType<typeof createRack>|null>(null),open=useRef(onOpen);open.current=onOpen;
  const [i,setI]=useState(0),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  useEffect(()=>{setReady(false);try{api.current=createRack(host.current!,list,{onReady:()=>setReady(true),onFail:()=>setFailed(true),onPick:k=>open.current(list[k]),onActive:k=>{setI(k);play('click')}})}catch{setFailed(true)}
    return()=>{api.current?.dispose();api.current=null}},[list]);
  useEffect(()=>{if(!blocked)api.current?.release()},[blocked]);
  const cur=list[Math.min(i,list.length-1)];
  const nudge=(d:number)=>api.current?.nudge(d*(innerWidth<640?3:1));
  const arrow=(d:number,cls:string)=><button aria-label={d<0?w.a.prev:w.a.next} onClick={()=>nudge(d)} className={'btn bg-white size-11 shrink-0 !p-0 '+cls}>{d<0?'‹':'›'}</button>;
  if(failed)return <div className="mt-4 flex gap-3 overflow-x-auto pb-3">{list.map(s=><button key={s.id} onClick={()=>onOpen(s)} className="card w-44 shrink-0 p-2"><Photo s={s} cls="aspect-[2/3] w-full"/><span className="text-xs">{isTa?s.ta:s.en}</span></button>)}</div>;
  return <div className="mx-auto mt-4 max-w-[1400px]">
    <div className="flex items-center gap-2">{arrow(-1,'hidden sm:block')}
      <div role="group" aria-label={w.rack} tabIndex={0} onKeyDown={e=>{if(e.key==='ArrowLeft')nudge(-1);if(e.key==='ArrowRight')nudge(1);if(e.key==='Enter')api.current?.pick()}}
        className="relative min-w-0 flex-1 aspect-[1.85] sm:aspect-[2.4] lg:aspect-[2.9] rounded-3xl bg-gradient-to-b from-[#FBF8F3] to-[#EFE5D6]">
        {!ready&&<div className="absolute inset-0 animate-pulse rounded-3xl bg-[#F2EBE0]"/>}
        <div ref={host} className="absolute inset-0 transition-opacity duration-200" style={{opacity:ready?1:0}}/></div>
      {arrow(1,'hidden sm:block')}</div>
    <div className="mt-3 flex items-center justify-center gap-4 tabular-nums">{arrow(-1,'sm:hidden')}<span>{String(i+1).padStart(2,'0')}/{String(list.length).padStart(2,'0')}</span>{arrow(1,'sm:hidden')}</div>
    <div className="dark mx-auto mt-3 grid max-w-3xl gap-3 rounded-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex sm:items-center">
      <div className="flex flex-1 justify-between gap-3"><h3 className="text-xl">{isTa?cur.ta:cur.en}</h3><b className="tabular-nums whitespace-nowrap">{rupee(cur.price)}</b></div>
      <div className="grid grid-cols-2 gap-2"><button className="press btn gold" disabled={!cur.stock} onClick={()=>onAdd(cur)}>{cur.stock?`+ ${w.bag}`:w.sold}</button><button className="btn bg-white text-[#1F1814]" onClick={()=>api.current?api.current.pick():onOpen(cur)}>{w.open}</button></div></div>
  </div>;
}
