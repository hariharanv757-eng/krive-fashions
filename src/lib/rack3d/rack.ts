import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Saree} from '../../data/sarees';
import {silkTextures} from '../../three/silkTextures';
const cache=new Map<string,ReturnType<typeof silkTextures>>(); // canvases survive Showroom <-> Rack toggles
const SP=1.5,W=1.26,H=1.9,VH=2.75,TOP=-.42;
type Hooks={onReady:()=>void;onActive:(i:number)=>void;onPick:(i:number)=>void;onFail:()=>void};
export function createRack(host:HTMLElement,list:Saree[],h:Hooks){
  const r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const el=r.domElement;el.style.cssText='width:100%;height:100%;touch-action:pan-y;cursor:grab';host.appendChild(el);
  r.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,2,.1,40);cam.position.set(0,-VH*.38,VH/2/Math.tan(Math.PI/12));
  const sun=new T.DirectionalLight('#ffe9c4',1.8);sun.position.set(2,2,4);scene.add(sun,new T.HemisphereLight('#fffaf0','#8a7258',1.7));
  const own:{dispose():void}[]=[],keep=<V extends {dispose():void}>(v:V)=>(own.push(v),v);
  const pm=keep(new T.PMREMGenerator(r));scene.environment=keep(pm.fromScene(new RoomEnvironment(),.04)).texture;scene.environmentIntensity=.55;
  const std=(color:string,metalness:number,roughness:number)=>keep(new T.MeshStandardMaterial({color,metalness,roughness}));
  const wood=std('#7a4a26',.05,.42),brass=std('#c9a255',.75,.3);
  const tube=(pts:number[][],rad:number)=>keep(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2]??0))),48,rad,12));
  const rail=new T.Mesh(keep(new T.CylinderGeometry(.035,.035,60,20)),brass);rail.rotation.z=Math.PI/2;scene.add(rail);
  const hook=tube([[0,-.26],[0,-.12],[.08,-.02],[.06,.07],[0,.095],[-.06,.06],[-.07,0]],.016);
  const bar=tube([[-W*.45,-.46],[-W*.32,-.36],[0,-.25],[W*.32,-.36],[W*.45,-.46]],.045);
  const cap=keep(new T.SphereGeometry(.046,16,10));
  const sc=document.createElement('canvas');sc.width=sc.height=128;const g=sc.getContext('2d')!,gr=g.createRadialGradient(64,64,8,64,64,64);
  gr.addColorStop(0,'#3a281855');gr.addColorStop(1,'#3a281800');g.fillStyle=gr;g.fillRect(0,0,128,128);
  const shadowMat=keep(new T.MeshBasicMaterial({map:keep(new T.CanvasTexture(sc)),transparent:true,depthWrite:false})),shadowGeo=keep(new T.PlaneGeometry(W*1.5,H*1.2));
  /* draped cloth: flares and folds toward the hem */
  const cloth=keep(new T.PlaneGeometry(W,H,48,40)),p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),low=.5-p.getY(i)/H;p.setXYZ(i,x*(.84+.16*low),p.getY(i)-.04*(x/W*2)**2*(1-low),Math.sin(x*17)*.06*(.25+low)-(x/W)**2*.22)}
  cloth.computeVertexNormals();

  const items=list.map((s,i)=>{const root=new T.Group(),mat=keep(new T.MeshStandardMaterial({color:s.base,roughness:.55,metalness:.1,side:T.DoubleSide}));
    const garment=new T.Mesh(cloth,mat);garment.position.y=TOP-H/2;garment.userData.i=i;
    const edge=new T.Mesh(cloth,std(s.accent,.1,.7));edge.position.set(0,TOP-H/2,-.025);
    root.add(garment,edge,new T.Mesh(hook,brass),new T.Mesh(bar,wood));
    for(const x of [-.45,.45]){const c=new T.Mesh(cap,wood);c.position.set(W*x,-.46,0);root.add(c)}
    const shadow=new T.Mesh(shadowGeo,shadowMat);scene.add(root,shadow);
    return {root,garment,edge,shadow,mat,a:0,w:0,z:0}});

  let dead=false,raf=0,pos=0,target=0,v=0,active=-1,hover=-1,pulled=-1,drag:{x:number;moved:number}|null=null,prev=0,acc=0,time=0,timer=0;
  const n=list.length,clamp=(k:number)=>Math.min(n-1,Math.max(0,k));
  function silk(i:number){const s=list[i],it=items[i],k=s.id+s.base;
    let t=cache.get(k);if(!t)cache.set(k,t=silkTextures(s));
    it.mat.map=t.map;it.mat.normalMap=t.normalMap;it.mat.metalnessMap=t.metalnessMap;it.mat.metalness=.6;it.mat.color.set('#fff');it.mat.needsUpdate=true;own.push(...Object.values(t))}
  function dress(i:number){const s=list[i],it=items[i],url=s.cutout||s.img;
    if(!url)return silk(i);
    it.mat.color.set('#efe5d6'); // pale placeholder while the photo loads
    new T.TextureLoader().load(url,photo=>{if(dead)return photo.dispose();photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=4;
      const img=photo.image as HTMLImageElement,k=Math.min(W/img.width,H/img.height),h=img.height*k;
      // unlit and not tone mapped, so the photo keeps its own colours; flat, so it is not stretched
      it.garment.geometry=keep(new T.PlaneGeometry(img.width*k,h));it.garment.position.y=TOP-h/2;
      (it.garment as T.Mesh).material=keep(new T.MeshBasicMaterial({map:keep(photo),alphaTest:.5,toneMapped:false,side:T.DoubleSide}));
      it.edge.visible=false;wake()},undefined,()=>{if(!dead){silk(i);wake()}})}
  function physics(){
    const before=v;
    if(!drag){v=(v+(target-pos)*.012)*.87;pos+=v}
    const dv=v-before;time+=.016;
    items.forEach((it,i)=>{const part=hover>=0&&i!==hover?(i<hover?-.035:.035)*(Math.abs(i-hover)===1?1:0):0;
      it.w=(it.w+dv*SP*.55*(1+(i%3)*.12)-(it.a-part)*.018)*.955;it.a=Math.max(-.24,Math.min(.24,it.a+it.w));
      it.z+=((i===pulled?1.1:Math.max(0,1-Math.abs(i-pos))*.22)-it.z)*.14});
    for(let i=0;i+1<n;i++){const a=items[i],b=items[i+1];if(a.a-b.a>.09){const m=(a.w+b.w)/2;a.w=m-.002;b.w=m+.002}}
    if(drag)v*=.8;
  }
  function draw(){
    items.forEach((it,i)=>{const x=(i-pos)*SP;it.root.position.set(x,0,it.z);it.root.rotation.set(Math.min(.12,Math.abs(v)*.7),Math.max(-.35,Math.min(.35,-v*2.2)),it.a);
      it.garment.rotation.y=it.edge.rotation.y=Math.sin(time*5+i)*Math.min(.12,Math.abs(it.w)*4);it.shadow.position.set(x+.14-it.a,TOP-H/2-.1,-.45)});
    r.render(scene,cam);
    const now=clamp(Math.round(pos));if(now!==active){active=now;h.onActive(now)}
  }
  function loop(ms:number){
    acc+=Math.min(50,ms-prev);prev=ms;while(acc>=16){physics();acc-=16}draw();
    const still=!drag&&Math.abs(v)<.0008&&Math.abs(target-pos)<.004&&items.every((it,i)=>Math.abs(it.w)<.0006&&Math.abs(it.z-(i===pulled?1.1:Math.max(0,1-Math.abs(i-pos))*.22))<.005);
    raf=still?0:requestAnimationFrame(loop);
  }
  function wake(){if(!raf&&!dead){prev=performance.now();raf=requestAnimationFrame(loop)}}
  const ray=new T.Raycaster();
  const hit=(e:PointerEvent)=>{const b=el.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);
    return (ray.intersectObjects(items.map(i=>i.garment))[0]?.object.userData.i as number|undefined)??-1};
  const pick=(i:number)=>{if(i<0||pulled>=0)return;pulled=i;target=i;wake();timer=window.setTimeout(()=>h.onPick(i),380)};
  el.onpointerdown=e=>{drag={x:e.clientX,moved:0};v=0;el.setPointerCapture(e.pointerId);wake()};
  el.onpointermove=e=>{if(drag){const dx=e.clientX-drag.x,units=dx/el.clientHeight*VH/SP;drag.x=e.clientX;drag.moved+=Math.abs(dx);v=Math.max(-.2,Math.min(.2,-units));pos=Math.max(-.4,Math.min(n-.6,pos-units))}
    else if(e.pointerType==='mouse'){const k=hit(e);if(k===hover)return;hover=k}wake()};
  el.onpointerup=e=>{if(!drag)return;const tap=drag.moved<7;drag=null;target=clamp(Math.round(pos+v*7));if(tap)pick(hit(e));wake()};
  el.onpointercancel=()=>{drag=null;target=clamp(Math.round(pos));wake()};
  el.onpointerleave=()=>{hover=-1;wake()};
  const wheel=(e:WheelEvent)=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();target=Math.max(0,Math.min(n-1,target+e.deltaX/220));wake()};
  el.addEventListener('wheel',wheel,{passive:false});
  const lost=(e:Event)=>{e.preventDefault();h.onFail()};el.addEventListener('webglcontextlost',lost);
  const size=new ResizeObserver(()=>{r.setSize(host.clientWidth,host.clientHeight,false);cam.aspect=host.clientWidth/host.clientHeight;cam.updateProjectionMatrix();draw();wake()});
  size.observe(host);
  target=pos=Math.min(2,n-1);
  let builder=0;
  const build=(i:number)=>{if(dead)return;if(i<n)dress(i);if(i===Math.min(4,n-1)){draw();h.onReady()}wake();if(i+1<n)(builder=window.setTimeout(()=>build(i+1),0))};
  build(0);
  return {
    nudge(d:number){target=clamp(Math.round(target)+d);wake()},
    pick:()=>pick(clamp(Math.round(pos))),
    release(){pulled=-1;wake()},
    dispose(){dead=true;cancelAnimationFrame(raf);clearTimeout(timer);clearTimeout(builder);size.disconnect();el.removeEventListener('webglcontextlost',lost);el.removeEventListener('wheel',wheel);
      new Set(own).forEach(o=>o.dispose());r.dispose();r.forceContextLoss();el.remove()}};
}
