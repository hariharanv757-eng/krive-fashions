import type {IncomingMessage,ServerResponse} from 'node:http';
import {createHash} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
export type Req=IncomingMessage&{body?:unknown};
export type Res=ServerResponse&{status(n:number):Res;json(b:unknown):void};
export class Fail extends Error{constructor(public code:number,message:string){super(message)}}
export function env(name:string){const v=process.env[name];if(!v)throw new Fail(500,'Server is not configured.');return v}
export const admin=()=>createClient(env('VITE_SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}});
export const razorpayOn=()=>{const a=!!process.env.RAZORPAY_KEY_ID,b=!!process.env.RAZORPAY_KEY_SECRET;if(a!==b)throw new Fail(500,'Server is not configured.');return a};
export async function limit(req:Req,route:string,max:number){
  const ip=String(req.headers['x-real-ip']??req.headers['x-forwarded-for']??'?').split(',')[0].trim();
  const key=route+':'+createHash('sha256').update(ip).digest('hex');
  const {data,error}=await admin().rpc('hit_rate_limit',{p_key:key,p_max:max,p_seconds:60});
  if(error)throw new Fail(500,'Please try again shortly.');
  if(!data)throw new Fail(429,'Too many requests. Wait a minute and try again.');
}
/* method, origin and error handling shared by every route */
export const route=(run:(req:Req,body:Record<string,unknown>)=>Promise<object>)=>async(req:Req,res:Res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Vary','Origin');
  try{
    let origin=req.headers.origin??'';
    if(!origin&&req.headers.referer)try{origin=new URL(req.headers.referer).origin}catch{/* invalid referer */}
    const dev=process.env.VERCEL_ENV!=='production'&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const ok=!!origin&&(origin===process.env.ALLOWED_ORIGIN?.replace(/\/$/,'')||dev);
    if(ok)res.setHeader('Access-Control-Allow-Origin',origin);
    if(req.method==='OPTIONS'&&ok){res.setHeader('Access-Control-Allow-Methods','POST');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.statusCode=204;return res.end()}
    if(req.method!=='POST'){res.setHeader('Allow','POST');throw new Fail(405,'Method not allowed.')}
    if(!ok)throw new Fail(403,'Origin not allowed.');
    if(!String(req.headers['content-type']).startsWith('application/json'))throw new Fail(400,'Send JSON.');
    let body:unknown;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{throw new Fail(400,'Invalid JSON.')}
    if(!body||typeof body!=='object'||JSON.stringify(body).length>5000)throw new Fail(400,'Invalid request.');
    res.status(200).json(await run(req,body as Record<string,unknown>));
  }catch(e){const f=e instanceof Fail?e:new Fail(500,'Something went wrong.');res.status(f.code).json({error:f.message})}
};
