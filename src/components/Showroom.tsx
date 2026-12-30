import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {SAREES,VARIANTS,NAMES,loadFailed,rupee,type Saree} from '../data/sarees';
import type {Tr} from '../i18n/translations';
import Photo,{FadePhoto,getImage} from './Photo';
type P={mode:'show'|'rack';setMode:(m:'show'|'rack')=>void;w:Tr;isTa:boolean;list:Saree[];cat:string;setCat:(c:string)=>void;color:string;setColor:(c:string)=>void;sort:number;setSort:(n:number)=>void;blocked:boolean;onOpen:(s:Saree)=>void;onAdd:(s:Saree)=>void};
const loadRack=()=>import('./ThreeRackStage'),Rack=lazy(loadRack);
const useMedia=(q:string)=>{const [m,set]=useState(()=>matchMedia(q).matches);useEffect(()=>{const x=matchMedia(q),f=()=>set(x.matches);x.addEventListener('change',f);return()=>x.removeEventListener('change',f)},[q]);return m};
export default function Showroom({mode,setMode,w,isTa,list,cat,setCat,color,setColor,sort,setSort,blocked,onOpen,onAdd}:P){
  const [i,setI]=useState(0),[rp,setRp]=useState(0),[near,setNear]=useState(false),[look,setLook]=useState<Record<string,number>>({});
  const root=useRef<HTMLElement>(null),swipe=useRef(0),swiped=useRef(false);
  const mobile=useMedia('(max-width:639px)'),n=list.length;
  useEffect(()=>{setI(0);setRp(0)},[list]);
  const dress=(s:Saree):Saree=>({...s,...(look[s.id]?VARIANTS[s.id][look[s.id]-1]:{})});
  const rack=useMemo(()=>list.map(dress).slice(rp*24,rp*24+24),[list,look,rp]),racks=Math.ceil(list.length/24);
  const dressed=useMemo(()=>list.map(dress),[list,look]);
  useEffect(()=>{const t=setTimeout(()=>void loadRack(),1500);return()=>clearTimeout(t)},[]);
  useEffect(()=>{const o=new IntersectionObserver(([e])=>{if(e.isIntersecting){setNear(true);o.disconnect()}},{rootMargin:'600px'});o.observe(root.current!);return()=>o.disconnect()},[]);
  const at=(k:number)=>((k%n)+n)%n, idx=n?at(i):0, cur=n?dress(list[idx]):null;
  const step=(d:number)=>{if(!n)return;if(mobile){const pages=Math.ceil(n/3);setI((((Math.floor(idx/3)+d)%pages+pages)%pages)*3)}else setI(at(idx+d))};
  useEffect(()=>{if(n)[-1,1].forEach(d=>void getImage(dress(list[at(idx+d)])))},[idx,list]);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{const r=root.current!.getBoundingClientRect();
      if(blocked||mode==='rack'||r.top>innerHeight/2||r.bottom<innerHeight/2||(e.target as HTMLElement).closest('input,select'))return;
      if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
    addEventListener('keydown',f);return()=>removeEventListener('keydown',f)});
  const card=(s:Saree)=><button key={s.id} onClick={()=>{if(!swiped.current)setI(list.findIndex(x=>x.id===s.id))}} className="min-w-0 text-center">
    <span className={'block rounded-2xl border bg-white/60 p-1 '+(s.id===cur?.id?'border-[#A88446] ring-2 ring-[#A88446]':'border-[#2b211a14]')}><Photo s={dress(s)} cls="aspect-[2/3] w-full"/></span>
    <span className="mt-2 block text-xs leading-snug">{isTa?s.ta:s.en}</span><span className="text-xs font-semibold tabular-nums">{rupee(s.price)}</span></button>;
  const side=[...new Set([-2,-1,1,2].map(d=>n?at(idx+d):0))].filter(k=>k!==idx).map(k=>list[k]).filter(Boolean);
  const arrow=(d:number)=><button aria-label={d<0?w.a.prev:w.a.next} onClick={()=>step(d)} className="btn bg-white size-11 shrink-0 !p-0">{d<0?'‹':'›'}</button>;
  const cards=(items:Saree[])=><div className="flex gap-5">{items.map(s=><div key={s.id} className="w-[clamp(128px,13.2vw,210px)]">{card(s)}</div>)}</div>;
  const page=list.slice(Math.floor(idx/3)*3,Math.floor(idx/3)*3+3);
  return <section id="shop" ref={root} className="relative overflow-x-clip bg-gradient-to-b from-[#FBF8F3] to-[#F2EBE0] px-3 pt-20 pb-6">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2">
      {Object.entries(w.cats).map(([k,v])=><button key={k} aria-pressed={cat===k} onClick={()=>setCat(k)} className={'btn '+(cat===k?'dark':'bg-white')}>{v}</button>)}
      <div className="flex flex-wrap justify-center gap-1.5">{[...new Set(SAREES.map(s=>s.base))].map(c=><button key={c} aria-label={NAMES[c][+isTa]} title={NAMES[c][+isTa]} aria-pressed={color===c} onClick={()=>setColor(color===c?'':c)} className="size-6 rounded-full border-2 border-white shadow aria-pressed:ring-2 ring-[#A88446]" style={{background:c}}/>)}</div>
      <div className="flex rounded-full bg-[#eadfce] p-1">{(['show','rack'] as const).map(m=><button key={m} aria-pressed={mode===m} onPointerEnter={()=>void loadRack()} onFocus={()=>void loadRack()} onClick={()=>setMode(m)} className={'btn !border-0 '+(mode===m?'dark':'')}>{m==='show'?w.shop:w.rack}</button>)}</div>
      <select aria-label={w.a.sort} value={sort} onChange={e=>setSort(+e.target.value)} className="btn bg-white">{w.sorts.map((t,k)=><option key={t} value={[0,1,-1][k]}>{t}</option>)}</select>
    </div>
    {!SAREES.length?<div className="py-24 text-center"><p className="serif text-2xl">{loadFailed?w.failed:w.soon}</p><a href="/admin" className="text-xs underline opacity-60">{w.owner}</a></div>:mode==='rack'&&n?!near?<div className="min-h-[60svh]"/>:<Suspense fallback={<div className="mx-auto mt-4 max-w-[1400px] aspect-[1.85] sm:aspect-[2.4] lg:aspect-[2.9] animate-pulse rounded-3xl bg-[#F2EBE0]"/>}><Rack w={w} isTa={isTa} list={rack.length?rack:dressed.slice(0,24)} blocked={blocked} onOpen={onOpen} onAdd={onAdd}/>{racks>1&&<div className="mt-3 flex justify-center gap-2">{Array.from({length:racks},(_,k)=><button key={k} aria-pressed={rp===k} className={'btn '+(rp===k?'dark':'bg-white')} onClick={()=>setRp(k)}>{k+1}</button>)}</div>}</Suspense>:!cur?<p className="py-24 text-center">{w.none}</p>:<>
      <div className="relative mt-4 isolate">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-full w-[min(34rem,90%)] -translate-x-1/2 rounded-t-full border border-[#A88446]/25 bg-[radial-gradient(ellipse_at_50%_35%,#fffdf8,transparent_70%)]"/>
          {[8,76].map(x=><div key={x} className="absolute top-12 hidden h-[85%] w-[16%] rounded-t-full border border-[#A88446]/15 lg:block" style={{left:`${x}%`}}/>)}
          <div className="serif absolute inset-x-0 top-[28%] text-center text-[11vw] leading-none opacity-[.07] whitespace-nowrap">KRIVE FASHIONS</div>
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#d9c8ad]/55 to-transparent"/></div>
        <div className="flex items-center justify-center gap-5">
          <div className="hidden lg:flex items-center gap-5">{arrow(-1)}{cards(side.slice(0,2))}</div>
          <button onClick={()=>onOpen(cur)} className="min-w-0 flex-1 max-w-md"><FadePhoto s={cur} cls="h-[46svh] sm:h-[58svh] w-full"/></button>
          <div className="hidden lg:flex items-center gap-5">{cards(side.slice(2))}{arrow(1)}</div>
        </div></div>
      <div className="mt-4 hidden sm:flex items-center justify-center gap-4 lg:hidden">{arrow(-1)}<div className="grid flex-1 grid-cols-4 gap-4">{side.map(card)}</div>{arrow(1)}</div>
      <div className="sm:hidden">
        <div className="mt-3 grid grid-cols-3 gap-2 touch-pan-y" onPointerDown={e=>{swipe.current=e.clientX;swiped.current=false}} onPointerUp={e=>{const d=e.clientX-swipe.current;if(Math.abs(d)>50){swiped.current=true;step(d<0?1:-1)}}}>{page.map(card)}</div>
        <div className="mt-3 flex items-center justify-center gap-4 tabular-nums">{arrow(-1)}<span>{String(idx+1).padStart(2,'0')}/{String(n).padStart(2,'0')}</span>{arrow(1)}</div></div>
      <div className="dark mx-auto mt-4 grid max-w-3xl gap-3 rounded-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:flex sm:items-center">
        <div className="flex flex-1 items-start justify-between gap-3"><div><h3 className="text-xl">{isTa?cur.ta:cur.en}</h3><p className="text-xs opacity-70">{w.cats[cur.cat as keyof Tr['cats']]}</p>
          {VARIANTS[cur.id]&&<div className="mt-2 flex gap-2">{[SAREES.find(s=>s.id===cur.id)!,...VARIANTS[cur.id]].map((v,k)=><button key={v.base} aria-label={NAMES[v.base][+isTa]} aria-pressed={(look[cur.id]??0)===k} onClick={()=>setLook({...look,[cur.id]:k})} className="size-5 rounded-full border border-white/70 aria-pressed:ring-2 ring-[#E2C98A]" style={{background:v.base}}/>)}</div>}</div>
          <p className="font-semibold tabular-nums whitespace-nowrap">{rupee(cur.price)}</p></div>
        <div className="grid grid-cols-2 gap-2"><button className="press btn gold" disabled={!cur.stock} onClick={()=>onAdd(cur)}>{cur.stock?`+ ${w.bag}`:w.sold}</button><button className="btn bg-white text-[#1F1814]" onClick={()=>onOpen(cur)}>{w.open}</button></div>
      </div></>}
  </section>;
}
