/* Browser-only stand-in for Supabase, used when no keys are set. Data never leaves this device. */
type Row=Record<string,unknown>;
const open=()=>new Promise<IDBDatabase>((ok,no)=>{const r=indexedDB.open('krive-preview',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function kv(key:string,value?:Row[]):Promise<Row[]>{
  const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv',value?'readwrite':'readonly'),s=t.objectStore('kv'),r=value?s.put(value,key):s.get(key);
    t.oncomplete=()=>{d.close();ok(value??(r.result as Row[])??[])};t.onerror=t.onabort=()=>{d.close();no(t.error)}});
}
function from(table:string){
  let end=Infinity,op='select',val:Row={},id:unknown;
  const run=async()=>{try{let rows=await kv(table);
    if(op==='insert')rows=await kv(table,[{...val,id:crypto.randomUUID(),created_at:new Date().toISOString()},...rows]);
    if(op==='update')rows=await kv(table,rows.map(r=>r.id===id?{...r,...val}:r));
    if(op==='delete')rows=await kv(table,rows.filter(r=>r.id!==id));
    return {data:rows.slice(0,end+1),error:null}}catch(error){return {data:null,error}}};
  const b={select:()=>b,order:()=>b,range:(_:number,to:number)=>{end=to;return b},eq:(_:string,v:unknown)=>{id=v;return b},insert:(v:Row)=>{op='insert';val=v;return b},update:(v:Row)=>{op='update';val=v;return b},delete:()=>{op='delete';return b},
    maybeSingle:async()=>({data:{user_id:'preview'},error:null}),then:(ok:(x:Awaited<ReturnType<typeof run>>)=>unknown,no?:(e:unknown)=>unknown)=>run().then(ok,no)};
  return b;
}
const files=new Map<string,string>();let signedIn=true;const listeners=new Set<(e:string)=>void>();
export const localDb={from,
  auth:{getUser:async()=>({data:{user:signedIn?{id:'preview'}:null}}),signInWithPassword:async()=>{signedIn=true;return {error:null}},signOut:async()=>{signedIn=false;listeners.forEach(f=>f('SIGNED_OUT'))},
    onAuthStateChange:(f:(e:string)=>void)=>{listeners.add(f);return {data:{subscription:{unsubscribe:()=>listeners.delete(f)}}}}},
  storage:{from:()=>({upload:(name:string,blob:Blob)=>new Promise<{error:null}>(ok=>{const r=new FileReader();r.onload=()=>{files.set(name,String(r.result));ok({error:null})};r.readAsDataURL(blob)}),
    getPublicUrl:(name:string)=>({data:{publicUrl:files.get(name)??''}}),remove:async()=>({error:null})})}};
