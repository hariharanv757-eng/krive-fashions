import {useEffect,useRef,useState} from 'react';
import {PREVIEW} from '../lib/supabase';
import Orders from './Orders';
import {db} from '../lib/supabase';
import {NAMES,rupee,safeUrl} from '../data/sarees';
type Row={id:string;name_en:string;name_ta:string;price:number;category:string;color:string;description_en:string;in_stock:boolean;main_image_url:string|null;rack_cutout_url:string|null;extra_image_urls:string[];voice_note_url:string|null};
const field='w-full rounded-xl border border-[#2b211a33] bg-white p-3';
async function shrink(f:File,alpha=false){
  if(!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('Use a JPG, PNG or WebP photo.');
  const b=await createImageBitmap(f),k=Math.min(1,1600/b.width),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d')!.drawImage(b,0,0,c.width,c.height);
  const to=(t:string)=>new Promise<Blob>(r=>c.toBlob(x=>r(x!),t,.82));
  let out=await to('image/webp');if(out.type!=='image/webp')out=await to(alpha?'image/png':'image/jpeg');return out;
}
async function upload(bucket:string,blob:Blob){
  const type=blob.type.split(';')[0],max=bucket==='voice-notes'?3:5;
  if(blob.size>max*1048576)throw Error(`File is over ${max} MB.`);
  const name=`${crypto.randomUUID()}.${type.split('/')[1]}`,{error}=await db.storage.from(bucket).upload(name,blob,{contentType:type,cacheControl:'31536000, immutable'});
  if(error)throw Error('Upload failed. Check your connection and try again.');
  return db.storage.from(bucket).getPublicUrl(name).data.publicUrl;
}
const remove=(urls:(string|null)[])=>Promise.all(urls.map(u=>{const m=u?.match(/(saree-images|voice-notes)\/([\w-]+\.\w+)$/);return m&&db.storage.from(m[1]).remove([m[2]])}));
function Recorder({onDone}:{onDone:(b:Blob|null)=>void}){
  const rec=useRef<MediaRecorder|null>(null),[sec,setSec]=useState(-1),[url,setUrl]=useState(''),[err,setErr]=useState('');
  useEffect(()=>{if(sec<0)return;if(sec>=10){rec.current?.stop();return}const t=setTimeout(()=>setSec(sec+1),1000);return()=>clearTimeout(t)},[sec]);
  useEffect(()=>()=>{if(rec.current?.state==='recording')rec.current.stop()},[]);
  const start=async()=>{try{const stream=await navigator.mediaDevices.getUserMedia({audio:true}),r=new MediaRecorder(stream),parts:Blob[]=[];
    r.ondataavailable=e=>parts.push(e.data);r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const b=new Blob(parts,{type:r.mimeType});setUrl(URL.createObjectURL(b));onDone(b);setSec(-1)};
    rec.current=r;r.start();setSec(0);setErr('')}catch{setErr('Allow microphone access to record.')}};
  return <div className="space-y-2"><button type="button" className="btn dark" onClick={()=>sec<0?start():rec.current?.stop()}>{sec<0?(url?'Record again':'● Record 10s Tamil voice note'):`Stop (${sec}/10s)`}</button>{url&&<audio controls src={url} className="w-full"/>}<p role="alert" className="text-sm text-red-800">{err}</p></div>;
}
export default function Admin(){
  const [ok,setOk]=useState<boolean|null>(null),[rows,setRows]=useState<Row[]>([]),[edit,setEdit]=useState<Row|'new'|null>(null);
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[view,setView]=useState('Catalog'),[q,setQ]=useState(''),[tab,setTab]=useState('All'),voice=useRef<Blob|null>(null);
  const load=async()=>{const {data,error}=await db.from('sarees').select('*').order('created_at',{ascending:false});if(error)setMsg('Could not load sarees.');else setRows(data as Row[])};
  const check=async()=>{const {data:{user}}=await db.auth.getUser();if(!user)return setOk(false);
    const {data}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
    if(!data){await db.auth.signOut();setMsg('This account is not an admin.');return setOk(false)}setOk(true);void load()};
  useEffect(()=>{void check();const {data}=db.auth.onAuthStateChange(e=>{if(e==='SIGNED_OUT'){setOk(false);setRows([])}});return()=>data.subscription.unsubscribe()},[]);
  useEffect(()=>{if(!ok)return;let t=0;const arm=()=>{clearTimeout(t);t=window.setTimeout(()=>void db.auth.signOut(),30*60e3)};arm();addEventListener('pointerdown',arm);addEventListener('keydown',arm);
    return()=>{clearTimeout(t);removeEventListener('pointerdown',arm);removeEventListener('keydown',arm)}},[ok]);
  if(ok===null)return <p className="p-8">Checking sign-in…</p>;
  if(!ok)return <form className="mx-auto max-w-sm space-y-3 p-6" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.auth.signInWithPassword({email:String(f.get('email')).trim(),password:String(f.get('password'))});if(error)setMsg('Wrong email or password.');else{setMsg('');void check()}}}>
    <h1 className="text-3xl">KRIVE Studio</h1><input name="email" type="email" required placeholder="Email" autoComplete="username" className={field}/><input name="password" type="password" required placeholder="Password" autoComplete="current-password" className={field}/><button className="btn gold w-full">Sign in</button><p role="alert">{msg}</p></form>;
  const save=async(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();if(busy)return;const f=new FormData(e.currentTarget),old=edit==='new'?null:edit;
    const text=(k:string)=>String(f.get(k)??'').trim(),file=(k:string)=>(f.getAll(k) as File[]).filter(x=>x.size),price=Number(text('price'));
    const main=file('main')[0],cut=file('cut')[0],extra=file('extra');
    if(!text('name_en')||!text('name_ta')||!(price>0&&price<=1e6))return setMsg('Enter both names and a price above 0.');
    if(!main&&!old?.main_image_url)return setMsg('Add the main photo.');
    if(extra.length>6)return setMsg('Choose at most 6 extra photos.');
    setBusy(true);setMsg('Uploading…');const added:string[]=[];
    const put=async(b:string,x:Blob)=>{const u=await upload(b,x);added.push(u);return u};
    try{const row={name_en:text('name_en'),name_ta:text('name_ta'),price,category:text('category'),color:text('color'),description_en:text('note'),in_stock:f.has('stock'),
        main_image_url:main?await put('saree-images',await shrink(main)):old!.main_image_url,
        rack_cutout_url:cut?await put('saree-images',await shrink(cut,true)):old?.rack_cutout_url??null,
        extra_image_urls:extra.length?await Promise.all(extra.map(async x=>put('saree-images',await shrink(x)))):old?.extra_image_urls??[],
        voice_note_url:voice.current?await put('voice-notes',voice.current):old?.voice_note_url??null};
      const {error}=old?await db.from('sarees').update(row).eq('id',old.id):await db.from('sarees').insert(row);
      if(error)throw Error('Could not save. Check the fields and try again.');
      if(old)await remove([main&&old.main_image_url||null,cut&&old.rack_cutout_url||null,...(extra.length?old.extra_image_urls:[]),voice.current&&old.voice_note_url||null]);
      setEdit(null);setMsg('Saved. Customers see it when they open or refresh the site.');await load();
    }catch(x){await remove(added);setMsg(x instanceof Error?x.message:'Could not save.')}finally{setBusy(false)}};
  const missing=(r:Row)=>!r.main_image_url||!r.voice_note_url;
  const shown=rows.filter(r=>(r.name_en+r.name_ta).toLowerCase().includes(q.toLowerCase())&&(tab==='All'||(tab==='In Stock'&&r.in_stock)||(tab==='Sold Out'&&!r.in_stock)||(tab==='Missing Voice Note'&&!r.voice_note_url)));
  if(edit){const r=edit==='new'?null:edit;return <form onSubmit={save} className="mx-auto max-w-md space-y-3 p-4">
    <h1 className="text-2xl">{r?'Edit saree':'Add saree'}</h1>
    {([['main','Main photo (full length)'],['cut','Rack cut-out (optional, 2:3 transparent)'],['extra','Extra angles (up to 6)']] as const).map(([n,l])=><label key={n} className="block text-sm">{l}<input type="file" name={n} accept="image/jpeg,image/png,image/webp" multiple={n==='extra'} className={field}/></label>)}
    <Recorder onDone={b=>voice.current=b}/>
    <input name="name_en" required maxLength={120} placeholder="Name (English)" defaultValue={r?.name_en} className={field}/>
    <input name="name_ta" required maxLength={120} placeholder="பெயர் (தமிழ்)" defaultValue={r?.name_ta} className={field}/>
    <input name="price" required type="number" min="1" max="1000000" step="0.01" inputMode="decimal" placeholder="Price ₹" defaultValue={r?.price} className={field}/>
    <select name="category" defaultValue={r?.category} className={field}>{['Kanchipuram','Banarasi','Organza','Cotton'].map(c=><option key={c}>{c}</option>)}</select>
    <select name="color" defaultValue={r?.color} className={field}>{Object.entries(NAMES).map(([hex,n])=><option key={hex} value={hex}>{n[0]} · {n[1]}</option>)}</select>
    <textarea name="note" maxLength={500} placeholder="Weave / blouse note (optional)" defaultValue={r?.description_en} className={field}/>
    <label className="flex gap-2"><input type="checkbox" name="stock" defaultChecked={r?.in_stock??true}/>In stock</label>
    <p role="status">{msg}</p><button disabled={busy} className="btn gold w-full">{busy?'Saving…':'Save'}</button><button type="button" disabled={busy} className="btn w-full" onClick={()=>setEdit(null)}>Cancel</button></form>}
  const open=(r:Row|'new')=>{voice.current=null;setMsg('');setEdit(r)};
  return <main className="mx-auto max-w-md space-y-3 p-4">
    <div className="flex justify-between"><h1 className="text-2xl">KRIVE Studio</h1><button className="btn" onClick={()=>void db.auth.signOut()}>Sign Out</button></div>
    {PREVIEW&&<p className="rounded-xl bg-amber-100 p-3 text-sm">Preview mode: no real sign-in, and everything stays in this browser. <a className="underline" href="/">View store</a></p>}
    <div className="grid grid-cols-2 gap-2">{['Catalog','Orders'].map(v=><button key={v} aria-pressed={view===v} className={'btn '+(view===v?'dark':'')} onClick={()=>setView(v)}>{v}</button>)}</div>
    {view==='Orders'?<Orders/>:<>
    <div className="grid grid-cols-4 gap-2 text-center text-xs tabular-nums">{[['Total',rows.length],['In stock',rows.filter(r=>r.in_stock).length],['Sold out',rows.filter(r=>!r.in_stock).length],['Missing media',rows.filter(missing).length]].map(([l,n])=><div key={l} className="card p-2"><b className="block text-xl">{n}</b>{l}</div>)}</div>
    <button className="btn gold w-full" onClick={()=>open('new')}>+ Add Saree</button>
    <input placeholder="Search" value={q} onChange={e=>setQ(e.target.value)} className={field}/>
    <div className="flex flex-wrap gap-1">{['All','In Stock','Sold Out','Missing Voice Note'].map(t=><button key={t} className={'btn '+(tab===t?'dark':'')} onClick={()=>setTab(t)}>{t}</button>)}</div>
    <p role="status">{msg}</p>
    {shown.map(r=><article key={r.id} className="card flex gap-3 p-3">{safeUrl(r.main_image_url)&&<img loading="lazy" src={r.main_image_url!} alt="" className="h-28 w-20 object-contain"/>}<div className="flex-1"><b>{r.name_en}</b><p className="tabular-nums">{rupee(Number(r.price))}</p>
      <div className="mt-2 flex flex-wrap gap-1"><button className="btn" onClick={()=>open(r)}>Edit</button>
        <button className="btn" onClick={async()=>{const {error}=await db.from('sarees').update({in_stock:!r.in_stock}).eq('id',r.id);if(error)setMsg('Could not update.');await load()}}>{r.in_stock?'In Stock':'Sold Out'}</button>
        <button className="btn" onClick={async()=>{if(!confirm(`Delete “${r.name_en}”? This cannot be undone.`))return;const {error}=await db.from('sarees').delete().eq('id',r.id);if(error)setMsg('Could not delete.');else await remove([r.main_image_url,r.rack_cutout_url,r.voice_note_url,...r.extra_image_urls]);await load()}}>Delete</button></div></div></article>)}
    </>}
  </main>;
}
