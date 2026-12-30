import {lazy,Suspense,useCallback,useEffect,useRef,useState} from 'react';
import type {Saree} from '../data/sarees';
import type {Tr} from '../i18n/translations';
import {swatch} from '../lib/swatch';
import {play} from '../lib/sound';
const Silk=lazy(()=>import('./Silk'));
const HEIGHTS=[100,100,150,80,160,150];
const TONES=['#641423','#124E5B','#1B5A3F'];
export default function StoryChapters({w,hero,go,filter}:{w:Tr;hero:Saree;go:(id:string)=>void;filter:(c:string)=>void}){
  const [layer,setLayer]=useState(-1),[feature,setFeature]=useState(0),[tab,setTab]=useState<keyof Tr['weaves']>('Kanchipuram');
  const [lite,setLite]=useState(false),[slow,setSlow]=useState(false);
  const box=useRef<HTMLElement>(null),state=useRef({layer,feature});state.current={layer,feature};
  const view=useCallback(()=>{const b=box.current!.getBoundingClientRect();return {...state.current,progress:Math.min(.88,Math.max(0,-b.top/(b.height-innerHeight))*.88)}},[]);
  const onSlow=useCallback(()=>setSlow(true),[]);
  useEffect(()=>play('silk'),[tab,layer,feature]);
  const tabs=Object.keys(w.weaves) as (keyof Tr['weaves'])[];
  return <section id="story" ref={box} className="relative">
    <div className="sticky top-0 h-svh"><Suspense fallback={<div className="h-full animate-pulse"/>}><Silk saree={hero} view={view} lite={lite} props badges={w.badges} glText={w.a.gl} onSlow={onSlow} labels={w.layers.map(l=>l[0])} onLayer={setLayer} className="relative h-full md:ml-[30%]"/></Suspense></div>
    <div className="relative -mt-[100svh] pointer-events-none">{HEIGHTS.map((h,n)=><div key={n} style={{minHeight:`${h}svh`}} className={'flex p-4 md:pl-16 '+(n===4?'items-center justify-center md:!pl-4':'items-end md:items-center')}>
      {n<4&&<div className="card pointer-events-auto max-w-md p-6 md:p-9"><h2 className={n?'text-3xl md:text-4xl':'text-4xl md:text-6xl'}>{w.chapters[n][0]}</h2><p className="mt-3 text-sm leading-relaxed">{w.chapters[n][1]}</p>
        {n===0&&<><button className="btn gold mt-5" onClick={()=>go('shop')}>{w.shop}</button><p className="mt-4 text-xs">{w.scroll}</p></>}
        {n===2&&layer>=0&&<p role="status" className="mt-4 border-l-2 border-[#A88446] pl-3 text-sm">{w.layers[layer][1]}</p>}</div>}
      {n===4&&<div className="card pointer-events-auto w-full max-w-3xl p-5"><h2 className="text-center text-3xl">{w.inside}</h2>
        <div role="tablist" className="relative mt-4 grid grid-cols-4 rounded-full bg-[#F2EBE0] p-1">
          <span className="absolute inset-y-1 left-1 rounded-full bg-white shadow transition-transform" style={{width:'calc(25% - 2px)',transform:`translateX(${tabs.indexOf(tab)*100}%)`}}/>
          {tabs.map(k=><button role="tab" aria-selected={k===tab} key={k} onClick={()=>setTab(k)} className="relative py-2 text-xs sm:text-sm">{w.cats[k].split(' ')[0]}</button>)}</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">{w.facts.map((f,i)=><button key={f} onClick={()=>filter(tab)} className="rounded-2xl p-3 text-left text-white" style={{background:TONES[i]}}>
          <img src={swatch(tab,i)} alt="" className="h-14 w-full rounded-xl object-cover"/>
          <b className="serif mt-2 block text-lg">{f}</b><span className="block text-xs">{w.weaves[tab][i]}</span><span className="mt-2 block text-xs underline">{w.filter}</span></button>)}</div></div>}
      {n===5&&<div className="pointer-events-auto w-full max-w-sm space-y-3">{w.features.map((f,i)=><button key={i} aria-pressed={feature===i} onClick={()=>setFeature(i)} onMouseEnter={()=>setFeature(i)} className={'block w-full rounded-3xl p-5 text-left text-white shadow-xl transition '+(feature===i?'scale-105':'opacity-80')} style={{background:TONES[i]}}><b className="serif text-2xl">{f[0]}</b><span className="mt-1 block text-sm">{f[1]}</span></button>)}</div>}
    </div>)}</div>
    {(slow||lite)&&<button className="btn fixed bottom-16 right-3 z-20 bg-amber-200" onClick={()=>{setLite(!lite);setSlow(false)}}>{lite?w.liteOn+' ✓':w.lite}</button>}
  </section>;
}
export function Closing({w,address,wa}:{w:Tr;address:string;wa:string}){
  return <section id="craft" className="mx-auto max-w-5xl space-y-4 p-4">
    <ol className="grid grid-cols-2 gap-3 md:grid-cols-4">{w.steps.map((s,i)=><li key={s} className="card p-4">{i+1}. {s}</li>)}</ol>
    <div className="grid gap-3 md:grid-cols-3">{w.trio.map((c,i)=><article key={i} className="card p-5"><span className="block size-10 rounded-full opacity-30" style={{background:TONES[i]}}/><h3 className="mt-3 text-2xl">{c[0]}</h3><p className="text-sm">{c[1]}</p></article>)}</div>
    <div className="rounded-3xl bg-[#1F1814] p-8 text-center text-white"><h2 className="text-3xl">{w.chapters[0][0]}</h2><p className="mt-2 text-sm">{address}</p><a className="btn gold mt-4 inline-block" href={wa} target="_blank">{w.wa}</a></div>
  </section>;
}
