import {useEffect,useState} from 'react';
import {db} from '../lib/supabase';
import {rupee} from '../data/sarees';
type O={id:string;razorpay_order_id:string;customer_name:string;customer_phone:string;customer_city:string;items:{name:string;qty:number}[];total_amount:number;status:string};
export default function Orders(){
  const [rows,setRows]=useState<O[]|null>(null),[msg,setMsg]=useState(''),[pages,setPages]=useState(1);
  useEffect(()=>{void db.from('orders').select('*').order('created_at',{ascending:false}).range(0,pages*20-1).then(({data,error})=>{if(error)setMsg('Could not load orders.');setRows((data??[]) as O[])})},[pages]);
  if(!rows)return <p>Loading…</p>;
  return <div className="space-y-3"><p role="status">{msg}</p>{!rows.length&&!msg&&<p className="card p-5">No orders yet.</p>}
    {rows.map(o=><article key={o.id} className="card space-y-1 p-3 text-sm"><div className="flex justify-between"><b>{o.razorpay_order_id}</b><span className={'rounded-full px-2 '+(o.status==='paid'?'bg-green-100':'bg-amber-100')}>{o.status}</span></div><p>{o.customer_name} · {o.customer_phone} · {o.customer_city}</p>
      {o.items.map((i,k)=><p key={k} className="opacity-70">{i.name} × {i.qty}</p>)}<p className="text-lg font-semibold tabular-nums">{rupee(Number(o.total_amount))}</p>
      <div className="flex gap-2"><button className="btn" onClick={()=>navigator.clipboard.writeText(o.customer_phone).then(()=>setMsg('Number copied.'),()=>setMsg('Could not copy.'))}>Copy number</button><a className="btn" target="_blank" rel="noreferrer" href={'https://wa.me/91'+o.customer_phone.replace(/\D/g,'')}>WhatsApp Customer</a></div></article>)}{rows.length===pages*20&&<button className="btn w-full" onClick={()=>setPages(pages+1)}>Load more</button>}</div>;
}
