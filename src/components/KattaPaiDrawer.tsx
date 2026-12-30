import {useState} from 'react';
import {NAMES,rupee,type Saree} from '../data/sarees';
import type {Tr} from '../i18n/translations';
import {db,PREVIEW} from '../lib/supabase';
import {STORE} from '../config/store';
import {payOnline} from '../lib/checkout';
import Photo from './Photo';
import PaperBill,{type Bill} from './PaperBill';
type Item=Saree&{key:string};
type P={w:Tr;isTa:boolean;items:Item[];cart:Record<string,number>;total:number;add:(k:string,d?:number)=>void;remove:(k:string)=>void;clear:()=>void;close:()=>void};
export default function KattaPaiDrawer({w,isTa,items,cart,total,add,remove,clear,close}:P){
  const t=(en:string,ta:string)=>isTa?ta:en;
  const [notes,setNotes]=useState<number[]>([]),[done,setDone]=useState<Bill|null>(null),[peek,setPeek]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const chips=[t('Gift box','பரிசுப் பெட்டி'),t('Call before delivery','வரும் முன் அழைக்கவும்'),t('Store pickup','கடையில் பெறுகிறேன்')];
  const bill=():Bill=>({id:'KF-'+Date.now().toString(36).toUpperCase(),at:new Date().toISOString(),total,lines:items.map(s=>({name:`${isTa?s.ta:s.en} (${NAMES[s.base][+isTa]})`,qty:cart[s.key],amount:s.price*cart[s.key]}))});
  const order=async(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();if(busy)return;const f=new FormData(e.currentTarget),v=(k:string)=>String(f.get(k)).trim(),b=bill();
    if(!v('name')||!v('city')||!/^[6-9]\d{9}$/.test(v('phone')))return setErr(t('Enter your name, city and a 10-digit mobile number.','பெயர், ஊர், 10 இலக்க கைபேசி எண் உள்ளிடவும்.'));
    setBusy(true);
    if(PREVIEW){const {error}=await db.from('orders').insert({razorpay_order_id:b.id,customer_name:v('name'),customer_phone:v('phone'),customer_city:v('city'),items:b.lines,notes:notes.map(i=>chips[i]),total_amount:total,status:'preview'});
      if(error){setBusy(false);return setErr(t('Could not save the preview order.','ஆர்டரைச் சேமிக்க முடியவில்லை.'))}
      setDone(b);clear()}
    else if((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')!=='wa'){setErr('');
      try{const paid=await payOnline(items.map(s=>({id:s.id,quantity:cart[s.key]})),{name:v('name'),phone:v('phone'),city:v('city'),notes},total);
        if(paid){setDone({...paid,at:b.at,paid:true});clear()}}catch(x){setErr(x instanceof Error?x.message:'Checkout failed.')}}
    else window.open(`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent([...b.lines.map(l=>`${l.name} x${l.qty}`),`Total ${rupee(total)}`,v('name'),v('phone'),v('city'),...notes.map(i=>chips[i])].join('\n'))}`,'_blank','noopener');
    setBusy(false)};
  const input='w-full rounded-xl border border-[#2b211a33] bg-white p-3';
  return <div className="backdrop fixed inset-0 z-40 bg-black/40" onClick={close}>
    <aside role="dialog" aria-label={w.bag} className="bag kora slide-in relative ml-auto flex h-full w-full max-w-sm flex-col" onClick={e=>e.stopPropagation()}>
      <div aria-hidden className="stitch"/>
      <div aria-hidden className="relative mx-auto h-16 w-52 shrink-0">
        <svg viewBox="0 0 208 64" className="size-full" fill="none"><path d="M24 64C24 4 184 4 184 64" stroke="#D8C7A4" strokeWidth="17"/><path d="M24 64C24 4 184 4 184 64" stroke="#8a6425" strokeWidth="1.4" strokeDasharray="5 4"/></svg>
        <span className="rod"/>{['left-1','right-1'].map(x=><span key={x} className={'patch '+x}/>)}</div>
      <div className="mx-auto mt-1 shrink-0"><span className="label">KRIVE FASHIONS • TRICHY</span></div>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto px-6 pb-7 pt-3">
      <div className="flex justify-between"><h2 className="text-3xl">{w.bag}</h2><button className="btn bg-white" onClick={close}>{t('Close','மூடு')}</button></div>
      {done?<PaperBill bill={done}/>:!items.length?<p className="card p-5">{t('Your bag is empty. Add a saree from the Showroom.','பை காலியாக உள்ளது.')}</p>:<>
        {items.map((s,n)=><div key={s.key} style={{animationDelay:`${120+n*70}ms`}} className="rise card flex gap-3 p-3"><Photo s={s} cls="h-24 w-16 shrink-0"/><div className="min-w-0 flex-1 text-sm"><b>{isTa?s.ta:s.en}</b><p className="text-xs opacity-60">{w.cats[s.cat as keyof Tr['cats']]} · {NAMES[s.base][+isTa]}</p>
          <div className="mt-2 flex items-center gap-2 tabular-nums"><button aria-label={w.a.less} className="press btn !px-3" onClick={()=>add(s.key,-1)}>−</button><span key={cart[s.key]} className="bump">{cart[s.key]}</span><button aria-label={w.a.more} className="press btn !px-3" onClick={()=>add(s.key)}>+</button><b className="ml-auto">{rupee(s.price*cart[s.key])}</b></div>
          <button className="mt-1 text-xs underline" onClick={()=>remove(s.key)}>{t('Remove','நீக்கு')}</button></div></div>)}
        <p className="card flex justify-between p-3 text-lg font-semibold tabular-nums"><span>{t('Subtotal','மொத்தம்')}</span><span>{rupee(total)}</span></p>
        <div className="flex flex-wrap gap-2">{chips.map((c,i)=><button key={i} aria-pressed={notes.includes(i)} onClick={()=>setNotes(notes.includes(i)?notes.filter(x=>x!==i):[...notes,i])} className={'btn '+(notes.includes(i)?'dark':'bg-white')}>{c}</button>)}</div>
        <form onSubmit={order} noValidate className="space-y-2"><input name="name" maxLength={80} autoComplete="name" placeholder={t('Name','பெயர்')} className={input}/><input name="phone" maxLength={10} inputMode="numeric" autoComplete="tel-national" placeholder={t('Mobile number','கைபேசி எண்')} className={input}/><input name="city" maxLength={60} placeholder={t('City','ஊர்')} className={input}/>
          <p role="alert" className="text-sm text-red-800">{err}</p><button disabled={busy} className="press btn gold w-full">{PREVIEW?t('Place preview order','மாதிரி ஆர்டர்'):t('Pay online','ஆன்லைனில் செலுத்து')}</button>{!PREVIEW&&<button value="wa" disabled={busy} className="btn w-full bg-white">{t('Order on WhatsApp','வாட்ஸ்அப்பில் ஆர்டர்')}</button>}</form>
        <button className="btn w-full bg-white" aria-expanded={peek} onClick={()=>setPeek(!peek)}>{t('Preview Paper Bill','ரசீதைப் பார்')}</button>{peek&&<PaperBill bill={bill()}/>}</>}
      </div></aside></div>;
}
