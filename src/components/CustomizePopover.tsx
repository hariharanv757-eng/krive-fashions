import {useEffect,useState} from 'react';
import {COLORS,ZARI,NAMES,type Saree} from '../data/sarees';
import {tr} from '../i18n/translations';
import {play} from '../lib/sound';
export default function CustomizePopover({hero,set,isTa,match,onMatch}:{hero:Saree;set:(s:Saree)=>void;isTa:boolean;match:string;onMatch:()=>void}){
  const [open,setOpen]=useState(false);
  const [show,setShow]=useState(true),w=tr(isTa);
  useEffect(()=>{const o=new IntersectionObserver(([e])=>setShow(e.isIntersecting));o.observe(document.getElementById('story')!);return()=>o.disconnect()},[]);
  const change=(p:Partial<Saree>)=>{play('silk');set({...hero,...p,id:'custom'})};
  if(!show)return null;
  return <div className="fixed bottom-3 right-3 z-20 flex flex-col items-end gap-2">
    {open&&<div className="card p-4 space-y-3">
      {([['base',COLORS],['zari',ZARI]] as const).map(([k,v])=><div key={k} className="flex gap-2">{v.map(c=><button key={c} aria-label={k==='base'?NAMES[c]?.[+isTa]??w.a.silk:`${w.a.zari} ${v.indexOf(c)+1}`} aria-pressed={hero[k]===c} onClick={()=>change({[k]:c})} className="size-7 rounded-full border aria-pressed:ring-2 ring-[#1F1814]" style={{background:c}}/>)}</div>)}
      <div className="flex gap-2">{(isTa?['கோவில்','மயில்','வளைவு']:['Temple Korvai','Peacock Zari','Scallop']).map((n,i)=><button key={n} className={'btn !px-2 '+(hero.border===i?'gold':'')} onClick={()=>change({border:i})}>{n}</button>)}</div>
      <button className="underline text-sm" onClick={onMatch}>{match}</button></div>}
    <button className="btn dark" aria-expanded={open} onClick={()=>setOpen(!open)}>{isTa?'நெசவை மாற்று':'Customize weave'}</button>
  </div>;
}
