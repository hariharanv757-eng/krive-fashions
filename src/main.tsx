import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SAREES,HERO,loadCatalog,VARIANTS,NAMES,keyOf,fromKey,rupee,type Saree} from './data/sarees';
import {tr} from './i18n/translations';
import Viewer from './components/Viewer';
import KattaPaiDrawer from './components/KattaPaiDrawer';
import {PREVIEW} from './lib/supabase';
import {samplesOn} from './data/samples';
import Showroom from './components/Showroom';
import SearchOverlay from './components/SearchOverlay';
import Navbar from './components/Navbar';
import WelcomeGate from './components/WelcomeGate';
import CustomizePopover from './components/CustomizePopover';
import StoryChapters,{Closing} from './components/StoryChapters';
import {play} from './lib/sound';
import {STORE} from './config/store';
const Silk=lazy(()=>import('./components/Silk'));
import './index.css';

const load=<V,>(k:string,d:V):V=>{try{return JSON.parse(localStorage.getItem(k)!)??d}catch{return d}};
const save=(k:string,v:unknown)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{/* storage blocked */}};
function App(){
  const [ta,setTa]=useState(()=>load('ta',false)),[gate,setGate]=useState(()=>load<boolean|null>('ta',null)===null);
  const [cart,setCart]=useState<Record<string,number>>(()=>load('cart',{}));
  const [open,setOpen]=useState<Saree|null>(null),[drawer,setDrawer]=useState(false);
  const [mode,setMode]=useState<'show'|'rack'>('rack');
  const [cat,setCat]=useState('All'),[sort,setSort]=useState(0),[color,setColor]=useState(''),[finding,setFinding]=useState(false);
  const [hero,setHero]=useState(HERO),[bar,setBar]=useState(0);
  const search=useRef<HTMLInputElement>(null),w=tr(ta);
  const t=(en:string,tm:string)=>ta?tm:en, name=(s:Saree)=>ta?s.ta:s.en;
  useEffect(()=>{if(!gate)save('ta',ta);document.documentElement.lang=ta?'ta':'en'},[ta,gate]);useEffect(()=>save('cart',cart),[cart]);
  useEffect(()=>{const f=()=>setBar(scrollY/(document.body.scrollHeight-innerHeight)*100);addEventListener('scroll',f,{passive:true});return()=>removeEventListener('scroll',f)},[]);
  const list=useMemo(()=>{const l=SAREES.filter(s=>(cat==='All'||s.cat===cat)&&(!color||s.base===color));return sort?l.sort((a,b)=>(a.price-b.price)*sort):l},[cat,sort,color]);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setFinding(true)}};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[]);
  const add=(id:string,d=1)=>(d<0||fromKey(id)?.stock)&&(play('click'),setCart(c=>{const n={...c,[id]:(c[id]??0)+d};if(n[id]<1)delete n[id];return n}));
  const items=Object.keys(cart).flatMap(k=>{const s=fromKey(k);return s?[{...s,key:k}]:[]}), total=items.reduce((a,s)=>a+s.price*cart[s.key],0), count=items.reduce((a,s)=>a+cart[s.key],0);
  const wa=(text:string)=>`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`;
  const go=(id:string)=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'});

  const filter=(c:string)=>{setMode('show');setCat(c);setColor('');go('shop')};
  return <>
    <Navbar w={w} isTa={ta} count={count} bar={bar} go={id=>{if(id==='shop')setMode('show');go(id)}} onLang={()=>setTa(!ta)} onBag={()=>setDrawer(true)} onSearch={()=>setFinding(true)} onRack={()=>{setMode('rack');go('shop')}}/>
    {gate&&<WelcomeGate pick={v=>{setTa(v);setGate(false)}}/>}
    <StoryChapters w={w} hero={hero} go={go} filter={filter}/>

    <Showroom mode={mode} setMode={setMode} w={w} isTa={ta} list={list} cat={cat} setCat={setCat} color={color} setColor={setColor} sort={sort} setSort={setSort} blocked={!!open||drawer||finding||gate} onOpen={setOpen} onAdd={s=>add(keyOf(s))}/>
    {finding&&<SearchOverlay w={w} isTa={ta} close={()=>setFinding(false)} pick={setOpen}/>}
    <Closing w={w} address={STORE.address} wa={wa('Vanakkam KRIVE')}/>
    <footer className="flex justify-between gap-2 p-6 text-sm"><span>KRIVE FASHIONS · {STORE.address}</span><a href="/admin">Admin</a></footer>
    <CustomizePopover hero={hero} set={setHero} isTa={ta} match={w.match} onMatch={()=>filter('All')}/>

    {open&&<div className="fixed inset-0 z-40 flex items-end md:items-center justify-center bg-black/50" onClick={()=>setOpen(null)}>
      <div role="dialog" aria-label={open.en} className="grid max-h-[94svh] w-full max-w-4xl overflow-auto rounded-3xl bg-[#FBF8F3] md:grid-cols-2" onClick={e=>e.stopPropagation()}>
        <Viewer key={open.id} s={open} isTa={ta}/>
        <div className="p-6 space-y-4"><h3 className="text-3xl">{name(open)}</h3><p className="text-2xl tabular-nums">{rupee(open.price)}</p><p className="text-sm">{t('Tap the photo to see the detail. Ask us to confirm length, blouse piece and care.','நெருக்கமாகப் பார்க்கப் படத்தைத் தட்டவும். நீளம், ரவிக்கை, பராமரிப்பை எங்களிடம் கேளுங்கள்.')}</p>
          {open.note[0]&&<p className="text-sm">{open.note[+ta]||open.note[0]}</p>}<div className="card p-3"><b className="text-sm">{t('Akka’s voice note','அக்காவின் குரல் குறிப்பு')}</b>{open.voice?<audio key={open.voice} controls src={open.voice} className="mt-2 w-full"/>:<p className="text-xs opacity-60">{t('No voice note for this saree yet.','இந்தப் புடவைக்கு இன்னும் குரல் குறிப்பு இல்லை.')}</p>}</div>
          {VARIANTS[open.id]&&<div className="flex gap-2">{[SAREES.find(x=>x.id===open.id)!,...VARIANTS[open.id]].map(v=><button key={v.base} aria-label={NAMES[v.base][+ta]} className="size-8 rounded-full border-2 border-white shadow" style={{background:v.base}} onClick={()=>setOpen({...open,base:v.base,zari:v.zari,accent:v.accent})}/>)}</div>}
          <button disabled={!open.stock} className="press btn gold disabled:opacity-40" onClick={()=>{add(keyOf(open));setOpen(null);setDrawer(true)}}>{open.stock?w.put:w.sold}</button> <a className="btn inline-block" target="_blank" href={wa(`${open.en} (KRIVE-${open.id}) ${rupee(open.price)} ${location.origin}`)}>{w.ask}</a>
          <button className="btn block" onClick={()=>setOpen(null)}>{t('Close','மூடு')}</button></div>
      </div></div>}

    {drawer&&<KattaPaiDrawer w={w} isTa={ta} items={items} cart={cart} total={total} add={add} remove={k=>setCart(c=>{const n={...c};delete n[k];return n})} clear={()=>setCart({})} close={()=>setDrawer(false)}/>}
    {PREVIEW&&<button className="btn fixed bottom-3 left-3 z-20 bg-amber-100" onClick={()=>{save('samples',samplesOn()?0:1);location.reload()}}>{ta?'மாதிரிகள்':'Samples'}: {samplesOn()?'On':'Off'}</button>}
  </>;
}
const Admin=lazy(()=>import('./components/Admin'));
const root=createRoot(document.getElementById('root')!);
if(location.pathname.replace(/\/$/,'')==='/admin')root.render(<Suspense fallback={null}><Admin/></Suspense>);
else void loadCatalog().finally(()=>root.render(<App/>));
