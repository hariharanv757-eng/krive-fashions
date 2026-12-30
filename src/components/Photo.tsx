import {useEffect,useState} from 'react';
import type {Saree} from '../data/sarees';
const cache=new Map<string,Promise<string>>();
export function getImage(s:Saree){
  if(s.img)return Promise.resolve(s.img);
  const k=s.id+s.base+s.zari;let p=cache.get(k);
  if(!p)cache.set(k,p=import('../three/silkStage').then(m=>m.snapshot(s)));
  return p;
}
function useImage(s:Saree){const [v,set]=useState({src:'',alt:''});
  useEffect(()=>{let live=true;void getImage(s).then(src=>live&&set({src,alt:s.en}));return()=>{live=false}},[s.id,s.base,s.zari,s.img]);return v}
export default function Photo({s,cls}:{s:Saree;cls:string}){const {src,alt}=useImage(s);
  return src?<img src={src} alt={alt} draggable={false} className={'object-contain '+cls}/>:<div className={'animate-pulse rounded-2xl bg-[#F2EBE0]/60 '+cls}/>}
export function FadePhoto({s,cls}:{s:Saree;cls:string}){const now=useImage(s),[two,set]=useState([now,now]);
  useEffect(()=>{if(now.src)set(([,c])=>[c,now])},[now]);
  return <div className={'relative '+cls}>{two[0].src&&two[0].src!==two[1].src&&<img key={'o'+two[0].src} src={two[0].src} alt="" className="fade-out absolute inset-0 size-full object-contain"/>}
    {two[1].src&&<img key={two[1].src} src={two[1].src} alt={two[1].alt} className="fade-in absolute inset-0 size-full object-contain drop-shadow-xl"/>}</div>}
