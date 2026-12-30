type Line={name:string;qty:number;amount:number};
type Pay=Record<'razorpay_order_id'|'razorpay_payment_id'|'razorpay_signature',string>;
declare global{interface Window{Razorpay?:new(o:object)=>{open():void}}}
async function post(url:string,body:object){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json().catch(()=>null);
  if(!r.ok||!d)throw Error(d?.error??'Checkout is unavailable. Please order on WhatsApp.');return d;
}
const script=()=>new Promise<void>((ok,no)=>{if(window.Razorpay)return ok();const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=()=>ok();s.onerror=()=>{s.remove();no(Error('Could not load Razorpay.'))};document.head.append(s)});
/* resolves null when the customer closes the payment window */
export async function payOnline(items:{id:string;quantity:number}[],customer:{name:string;phone:string;city:string;notes:number[]},expected:number){
  const o=await post('/api/create-order',{items,customer});
  if(o.preview)throw Error('Online payment is not set up yet. Please order on WhatsApp.');
  if(o.amount!==Math.round(expected*100))throw Error('A price has changed. Refresh the page and check your bag.');
  await script();
  const pay=await new Promise<Pay|null>(done=>new window.Razorpay!({key:o.keyId,order_id:o.orderId,amount:o.amount,currency:o.currency,name:'KRIVE FASHIONS',prefill:{name:customer.name,contact:customer.phone},theme:{color:'#641423'},handler:done,modal:{ondismiss:()=>done(null)}}).open());
  if(!pay)return null;
  try{await post('/api/verify-payment',pay)}catch{throw Error(`Do not pay again. Contact us with payment ID ${pay.razorpay_payment_id}.`)}
  return {id:o.orderId as string,total:o.amount/100 as number,lines:o.lines as Line[]};
}
