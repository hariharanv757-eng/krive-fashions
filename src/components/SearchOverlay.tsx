import {useEffect,useState} from 'react';
import {SAREES,VARIANTS,NAMES,rupee,type Saree} from '../data/sarees';
import {tr,type Tr} from '../i18n/translations';
import Photo from './Photo';
export default function SearchOverlay({w,isTa,close,pick}:{w:Tr;isTa:boolean;close:()=>void;pick:(s:Saree)=>void}){
  const [q,setQ]=useState(''),[a,setA]=useState(0);
  const hay=(s:Saree)=>[s.en,s.ta,s.cat,tr(true).cats[s.cat as keyof Tr['cats']],...[s,...(VARIANTS[s.id]??[])].flatMap(v=>NAMES[v.base])].join(' ').toLowerCase();
  const res=SAREES.filter(s=>q.toLowerCase().split(/\s+/).every(t=>hay(s).includes(t)));
  useEffect(()=>{document.getElementById('hit-'+a)?.scrollIntoView({block:'nearest'})},[a]);
  const choose=(s?:Saree)=>{if(s){close();pick(s)}};
  return <div className="fixed inset-0 z-50 bg-[#1F1814]/45 p-3 pt-[10vh] backdrop-blur-sm" onClick={close}>
    <div role="dialog" aria-modal="true" aria-label={w.search} className="card mx-auto max-w-xl overflow-hidden" onClick={e=>e.stopPropagation()}>
      <input autoFocus role="combobox" aria-expanded aria-controls="hits" aria-activedescendant={res[a]?'hit-'+a:undefined} value={q} placeholder={w.a.hint}
        onChange={e=>{setQ(e.target.value);setA(0)}} onKeyDown={e=>{
          if(e.key==='Escape')close();if(e.key==='Tab')e.preventDefault();
          if(e.key==='ArrowDown'){e.preventDefault();setA(Math.min(Math.min(res.length,40)-1,a+1))}
          if(e.key==='ArrowUp'){e.preventDefault();setA(Math.max(0,a-1))}
          if(e.key==='Enter'&&!e.nativeEvent.isComposing)choose(res[a])}} className="w-full border-b border-[#2b211a14] bg-transparent p-4 outline-none"/>
      <ul id="hits" role="listbox" className="max-h-[60vh] overflow-auto p-2">{res.slice(0,40).map((s,k)=><li id={'hit-'+k} role="option" aria-selected={k===a} key={s.id} onMouseEnter={()=>setA(k)} onClick={()=>choose(s)} className="flex cursor-pointer items-center gap-3 rounded-2xl p-2 aria-selected:bg-[#F2EBE0]">
        <Photo s={s} cls="h-16 w-11 shrink-0"/><span className="flex-1 text-sm">{isTa?s.ta:s.en}<small className="block opacity-60">{w.cats[s.cat as keyof Tr['cats']]} · {NAMES[s.base][+isTa]}</small></span><b className="text-sm tabular-nums">{rupee(s.price)}</b></li>)}
        {!res.length&&<li className="p-4 text-sm">{SAREES.length?w.none:w.soon}</li>}</ul>
    </div></div>;
}
