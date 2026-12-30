import {randomUUID} from 'node:crypto';
import {route,razorpayOn,limit,admin,env,Fail} from './_lib.js';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTES=['Gift box','Call before delivery','Store pickup'];
const text=(v:unknown,max:number)=>{const s=typeof v==='string'?v.trim():'';if(!s||s.length>max)throw new Fail(400,'Check your name, city and mobile number.');return s};
export default route(async(req,body)=>{
  if(!razorpayOn())return {preview:true};
  await limit(req,'create',8);
  const items=body.items as {id?:unknown;quantity?:unknown}[],c=(body.customer??{}) as Record<string,unknown>;
  if(!Array.isArray(items)||!items.length||items.length>20)throw new Fail(400,'Your bag is empty or too large.');
  const qty=new Map<string,number>();
  for(const i of items){const id=i?.id,n=i?.quantity;
    if(typeof id!=='string'||!UUID.test(id)||qty.has(id)||typeof n!=='number'||!Number.isInteger(n)||n<1||n>10)throw new Fail(400,'Invalid item or quantity.');
    qty.set(id,n)}
  const name=text(c.name,80),city=text(c.city,60),phone=text(c.phone,10);
  if(!/^[6-9]\d{9}$/.test(phone))throw new Fail(400,'Enter a 10-digit mobile number.');
  const notes=Array.isArray(c.notes)?NOTES.filter((_,k)=>(c.notes as unknown[]).includes(k)):[];
  const db=admin(),{data,error}=await db.from('sarees').select('id,name_en,price,in_stock').in('id',[...qty.keys()]);
  if(error)throw new Fail(500,'Could not check prices. Try again.');
  if(data.length!==qty.size||data.some(s=>!s.in_stock))throw new Fail(400,'A saree in your bag is sold out or no longer listed.');
  let amount=0;const lines=data.map(s=>{const n=qty.get(s.id)!,paise=Math.round(Number(s.price)*100)*n;amount+=paise;return {id:s.id as string,name:s.name_en as string,qty:n,amount:paise/100}});
  const keyId=env('RAZORPAY_KEY_ID');
  const r=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(keyId+':'+env('RAZORPAY_KEY_SECRET')).toString('base64')},
    body:JSON.stringify({amount,currency:'INR',receipt:randomUUID()})});
  if(!r.ok)throw new Fail(502,'Payment service is unavailable. Try again.');
  const order=await r.json() as {id:string};
  const saved=await db.from('orders').insert({razorpay_order_id:order.id,customer_name:name,customer_phone:phone,customer_city:city,items:lines,notes,total_amount:amount/100,status:'pending'});
  if(saved.error)throw new Fail(500,'Could not save the order. You have not been charged.');
  return {orderId:order.id,amount,currency:'INR',keyId,lines};
});
