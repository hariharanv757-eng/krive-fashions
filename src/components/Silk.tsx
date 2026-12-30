import {useEffect,useRef} from 'react';
import type {Saree} from '../data/sarees';
import {createStage,type View} from '../three/silkStage';
type P={badges?:string[];glText?:string;saree:Saree;view?:()=>View;lite?:boolean;props?:boolean;onSlow?:()=>void;labels?:string[];onLayer?:(i:number)=>void;className?:string};
export default function Silk({saree,view,lite,props,onSlow,labels,onLayer,className,badges,glText}:P){
  const host=useRef<HTMLDivElement>(null),refs=useRef<HTMLButtonElement[]>([]);
  useEffect(()=>{try{const s=createStage(host.current!,saree,{view,lite,props,onSlow,badges,labels:refs.current});s.start();return s.dispose}catch{host.current!.append(glText??'3D preview needs WebGL.')}},[saree,view,lite,props,onSlow,badges]);
  return <div ref={host} className={'overflow-hidden '+className}>{labels?.map((l,i)=><button key={i} ref={e=>{if(e)refs.current[i]=e}} onClick={()=>onLayer?.(i)} className="btn absolute left-0 top-0 bg-white opacity-0 pointer-events-none before:absolute before:right-full before:top-1/2 before:w-8 before:border-t before:border-[#A88446]">{l}</button>)}</div>;
}
