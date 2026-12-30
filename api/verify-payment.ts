import {createHmac,timingSafeEqual} from 'node:crypto';
import {route,razorpayOn,limit,admin,env,Fail} from './_lib.js';
export default route(async(req,body)=>{
  if(!razorpayOn())return {preview:true};
  await limit(req,'verify',20);
  const {razorpay_order_id:o,razorpay_payment_id:p,razorpay_signature:s}=body;
  if(typeof o!=='string'||typeof p!=='string'||typeof s!=='string'||!/^order_\w{6,40}$/.test(o)||!/^pay_\w{6,40}$/.test(p)||!/^[0-9a-f]{64}$/.test(s))throw new Fail(400,'Invalid payment details.');
  const expected=createHmac('sha256',env('RAZORPAY_KEY_SECRET')).update(`${o}|${p}`).digest();
  if(!timingSafeEqual(expected,Buffer.from(s,'hex')))throw new Fail(400,'Payment could not be verified.');
  const {data,error}=await admin().from('orders').update({status:'paid',razorpay_payment_id:p}).eq('razorpay_order_id',o).select('id');
  if(error||!data.length)throw new Fail(500,'Payment received, but the order was not updated.');
  return {paid:true};
});
