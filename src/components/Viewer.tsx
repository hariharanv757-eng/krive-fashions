import {useEffect,useState} from 'react';
import type {Saree} from '../data/sarees';
import {getImage} from './Photo';
/* Always shows the uploaded photo; sarees without one get a labelled illustration. No tint or filter is applied. */
export default function Viewer({s,isTa}:{s:Saree;isTa:boolean}){
  const [art,setArt]=useState(''),[i,setI]=useState(0),[detail,setDetail]=useState(false),[at,setAt]=useState('50% 50%'),[over,setOver]=useState(false);
  useEffect(()=>{let live=true;if(!s.img)void getImage(s).then(u=>live&&setArt(u));return()=>{live=false}},[s.id,s.base,s.zari,s.img]);
  const all=s.img?[s.img,...s.extras]:[art].filter(Boolean),src=all[Math.min(i,all.length-1)];
  const scale=detail?2.6:over?1.45:1,t=(en:string,ta:string)=>isTa?ta:en;
  const point=(e:React.PointerEvent)=>{const b=e.currentTarget.getBoundingClientRect(),c=(n:number)=>Math.min(100,Math.max(0,n*100));setAt(`${c((e.clientX-b.left)/b.width)}% ${c((e.clientY-b.top)/b.height)}%`)};
  return <div className="space-y-3 p-4">
    <div className="flex justify-center gap-2">{[false,true].map(d=><button key={+d} aria-pressed={detail===d} className={'press btn '+(detail===d?'dark':'bg-white')} onClick={()=>setDetail(d)}>{d?t('Zoom / Detail','நெருக்கக் காட்சி'):t('Gallery Photo','புகைப்படம்')}</button>)}</div>
    <div className="frame group relative rounded-[28px] border border-[#A88446]/50 bg-[#FFFDF8] p-3 shadow-xl">
      <button aria-label={t('Zoom the photo','படத்தைப் பெரிதாக்கு')} aria-pressed={detail} onClick={e=>{point(e as unknown as React.PointerEvent);setDetail(!detail)}}
        onPointerMove={point} onPointerEnter={e=>setOver(e.pointerType==='mouse')} onPointerLeave={()=>setOver(false)}
        className={'relative block h-[48svh] w-full overflow-hidden rounded-[18px] md:h-[64svh] '+(detail?'cursor-zoom-out touch-none':'cursor-zoom-in')}>
        {src?<img key={src} src={src} alt={s.en} draggable={false} className="fade-in size-full object-contain transition-transform duration-300 ease-out" style={{transform:`scale(${scale})`,transformOrigin:at}}/>:<span className="block size-full animate-pulse bg-[#F2EBE0]"/>}
        {!detail&&<span key={'sheen'+src} aria-hidden className="sheen"/>}
      </button></div>
    {!s.img&&<p className="text-center text-xs opacity-60">{t('Illustration only. Photo coming soon.','விளக்கப்படம் மட்டுமே. புகைப்படம் விரைவில்.')}</p>}
    {all.length>1&&<div className="flex justify-center gap-2 overflow-x-auto p-1">{all.map((u,k)=><button key={k} aria-label={`${k+1}`} aria-pressed={i===k} onClick={()=>setI(k)} className="press shrink-0 rounded-xl border bg-white p-1 aria-pressed:ring-2 ring-[#A88446]"><img src={u} alt="" className="h-16 w-12 object-contain"/></button>)}</div>}
  </div>;
}
