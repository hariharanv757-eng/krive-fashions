import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Saree} from '../data/sarees';
import {silkTextures} from './silkTextures';
export type View={progress:number;layer:number;feature:number};
const BANDS=[[.72,1],[.3,.72],[.16,.3],[0,.16]]; // pallu, body, korvai, blouse (texture v)
const ss=T.MathUtils.smoothstep;

export function createStage(host:HTMLElement,s:Saree,opt:{view?:()=>View;labels?:HTMLElement[];lite?:boolean;props?:boolean;badges?:string[];shared?:T.WebGLRenderer;onSlow?:()=>void}){
  const r=opt.shared??new T.WebGLRenderer({antialias:!opt.lite,alpha:true,preserveDrawingBuffer:true});
  r.setPixelRatio(opt.lite?1:Math.min(devicePixelRatio,1.5));r.toneMapping=T.ACESFilmicToneMapping;
  r.domElement.style.cssText='width:100%;height:100%;touch-action:pan-y';host.prepend(r.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,60);
  const pm=new T.PMREMGenerator(r),env=pm.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;scene.environmentIntensity=.55;
  const key=new T.DirectionalLight('#ffe8bd',2);key.position.set(3,2,4);scene.add(key,new T.HemisphereLight('#fff8ee','#7a6450',.8));
  const tex=silkTextures(s),cloth=new T.Group();scene.add(cloth);
  const layers=BANDS.map(([a,b])=>{
    const g=new T.PlaneGeometry(2.6,4*(b-a),opt.lite?36:90,Math.ceil((b-a)*(opt.lite?40:110)));
    g.translate(0,4*((a+b)/2-.5),0);const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,a+uv.getY(i)*(b-a));
    const m=new T.MeshPhysicalMaterial({...tex,metalness:1,roughness:1,sheen:.5,sheenRoughness:.35,sheenColor:new T.Color(s.zari),clearcoat:.12,side:T.DoubleSide,transparent:true});
    const mesh=new T.Mesh(g,m);cloth.add(mesh);return {mesh,g,m,base:g.attributes.position.array.slice(),mid:4*((a+b)/2-.5)}});

  const props=new T.Group();scene.add(props);
  if(opt.props){
    const mat=(color:string,metalness=0,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
    const wood=mat('#8a5a32'),brass=mat('#c69c4f',.9,.28);
    const add=(p:T.Object3D,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};
    const [shuttle,spool,stack,lotus]=[0,1,2,3].map(()=>{const g=new T.Group();props.add(g);return g});
    add(shuttle,new T.SphereGeometry(.34,32,16),wood).scale.set(1.8,.3,.5);
    add(shuttle,new T.CylinderGeometry(.09,.09,.42,24),mat('#641423'),0,.09,0).rotation.z=Math.PI/2;
    add(spool,new T.CylinderGeometry(.2,.2,.38,32),mat('#d8b366',.95,.2));
    for(const y of [-.22,.22])add(spool,new T.CylinderGeometry(.28,.28,.07,32),wood,0,y,0);
    ['#641423','#124E5B','#1B5A3F','#B86B77'].forEach((c,i)=>add(stack,new T.BoxGeometry(.5,.08,.4),mat(c),i*.035,i*.1,0).rotation.y=i*.12);
    add(lotus,new T.CylinderGeometry(.24,.18,.08,32),brass);
    for(let i=0;i<10;i++){const a=i*Math.PI/5,p=add(lotus,new T.ConeGeometry(.08,.3,12),brass,Math.cos(a)*.22,.12,Math.sin(a)*.22);p.rotation.set(Math.sin(a)*.7,0,-Math.cos(a)*.7)}
  }
  const pills=new T.Group();scene.add(pills);
  opt.badges?.forEach(label=>{const c=document.createElement('canvas');c.width=384;c.height=112;const x=c.getContext('2d')!;x.fillStyle='#2b1b08';x.font="600 46px 'Noto Sans Tamil','Plus Jakarta Sans',sans-serif";x.textAlign='center';x.textBaseline='middle';x.fillText(label,192,58,350);
    const sh=new T.Shape();sh.absarc(.3,0,.14,-Math.PI/2,Math.PI/2,false);sh.absarc(-.3,0,.14,Math.PI/2,Math.PI*1.5,false);
    const pill=new T.Group();pill.add(new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelSize:.025,bevelThickness:.025}),new T.MeshStandardMaterial({color:'#d2b06a',metalness:.55,roughness:.55})));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const face=new T.Mesh(new T.PlaneGeometry(.82,.24),new T.MeshBasicMaterial({map,transparent:true}));face.position.z=.09;pill.add(face);pills.add(pill)});
  const spots=[[-1.9,1.3],[1.9,.9],[-1.8,-1.4],[1.8,-1.5]],v3=new T.Vector3(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf=0,p=0,drag=0,down:number|null=null,prev=0,slow=0;
  host.onpointerdown=e=>down=e.clientX;host.onpointerup=host.onpointerleave=()=>down=null;
  host.onpointermove=e=>{if(down!==null){drag+=(e.clientX-down)*.01;down=e.clientX}};

  function frame(ms:number,view:View,w:number,h:number){
    p+=(view.progress-p)*.08;const t=still?0:ms/1000;
    const open=ss(p,.12,.28),ex=ss(p,.28,.35)*(1-ss(p,.45,.52)),dive=ss(p,.56,.64)*(1-ss(p,.72,.78)),feat=ss(p,.74,.8);
    layers.forEach((l,i)=>{const pos=l.g.attributes.position;
      for(let k=0;k<pos.count;k++){const x=l.base[k*3],y=l.base[k*3+1],low=(2-y)/4;
        pos.setXYZ(k,x*(.72+.28*open)*(.76+.24*low),y,Math.sin(x*9)*(.2-.11*open)*(.35+low)+Math.sin(y*2+t*1.3+x)*.06*low)}
      pos.needsUpdate=true;l.g.computeVertexNormals();
      l.mesh.position.set(0,(1.5-i)*.5*ex,(i%2?-.3:.3)*ex);
      const dim=ex>.5&&view.layer>=0&&view.layer!==i;l.m.opacity+=((dim?.28:1)-l.m.opacity)*.15;
      const el=opt.labels?.[i];if(el){v3.set(1.15,l.mid+l.mesh.position.y,.3).applyMatrix4(cloth.matrixWorld).project(cam);
        el.style.transform=`translate(${Math.min((v3.x+1)/2*w,w-150)}px,${(1-v3.y)/2*h-16}px)`;el.style.opacity=String(ex);el.style.pointerEvents=ex>.6?'auto':'none'}});
    const turn=[0,-.55,0][view.feature]??0;
    cloth.rotation.y=drag+Math.sin(t*.4)*.12+open*(1-feat)*.5-ex*.2+turn*feat;
    cam.position.set(0,0,(7+ex*2.2)*Math.max(1,.75*h/w)-dive*5.6);
    key.position.x=view.feature===0&&feat>.5?1.2:Math.sin(t*.5+p*9)*3;key.intensity=2+(view.feature===0?feat*1.4:0)+Math.exp(-(((p-.51)*40)**2))*2;
    props.visible=pills.visible=dive<.2&&ex<.5;
    pills.children.forEach((o,i)=>{const [x,y]=[[-1.5,.15],[1.55,-.35],[.9,2]][i];o.position.set(x*(w<h?.7:1),y+Math.sin(t*.8+i*2)*.08,.7);o.rotation.y=Math.sin(t*.5+i)*.25});
    props.children.forEach((o,i)=>{const [x,y]=spots[i],narrow=w<h?.6:1;o.position.set(x*narrow,y+Math.sin(t+i*2)*.09-p*(i%2?.5:-.5),.4);o.rotation.set(.4,t*.25+i,.2)});
    r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();r.render(scene,cam);
  }
  const dispose=()=>{cancelAnimationFrame(raf);
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const m=o.material as T.MeshBasicMaterial;if(o.parent?.parent===pills)m.map?.dispose();m.dispose()}});
    Object.values(tex).forEach(x=>x.dispose());env.dispose();pm.dispose();if(!opt.shared){r.dispose();r.forceContextLoss()}r.domElement.remove()};
  return {
    start(){const loop=(ms:number)=>{const dt=ms-prev;prev=ms;
      if(!opt.lite&&dt<250){slow=dt>38?slow+1:Math.max(0,slow-1);if(slow===60)opt.onSlow?.()}
      if(host.getBoundingClientRect().bottom>0)frame(ms,opt.view?.()??{progress:0,layer:-1,feature:-1},host.clientWidth,host.clientHeight);
      raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)},
    still(){frame(0,{progress:0,layer:-1,feature:-1},720,1080);return r.domElement.toDataURL()},
    dispose};
}
const cache=new Map<string,string>();let shared:T.WebGLRenderer|undefined;
export function snapshot(s:Saree){
  const k=s.id+s.base+s.zari;let u=cache.get(k);
  if(!u){const el=document.createElement('div');try{const st=createStage(el,s,{lite:true,shared:shared??=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})});u=st.still();st.dispose();cache.set(k,u)}catch{return ''}}
  return u;
}
