import qrcode from 'qrcode-generator';
import {rupee} from '../data/sarees';
import {STORE} from '../config/store';
import {Crest} from './Navbar';
export type Bill={id:string;at:string;total:number;paid?:boolean;lines:{name:string;qty:number;amount:number}[]};
export default function PaperBill({bill}:{bill:Bill}){
  const q=qrcode(0,'M');q.addData(STORE.instagram);q.make();const n=q.getModuleCount();
  let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;
  return <div className="jagged bg-white px-5 py-7 text-sm text-[#1F1814]">
    <div className="flex flex-col items-center text-center"><Crest size={44}/><b className="serif text-xl">KRIVE FASHIONS</b><span>{STORE.address}</span><span className="text-xs opacity-60">{bill.id} · {new Date(bill.at).toLocaleString('en-IN')}</span></div>
    <ul className="my-3 border-y border-dashed py-2">{bill.lines.map((l,i)=><li key={i} className="flex justify-between gap-3 py-1"><span>{l.name} × {l.qty}</span><span className="tabular-nums whitespace-nowrap">{rupee(l.amount)}</span></li>)}</ul>
    <p className="flex justify-between text-lg font-semibold tabular-nums"><span>Total</span><span>{rupee(bill.total)}</span></p>
    <a href={STORE.instagram} target="_blank" rel="noopener noreferrer" className="mt-3 block text-center text-xs font-semibold text-[#641423]">
    <svg viewBox={`-4 -4 ${n+8} ${n+8}`} className="mx-auto size-36 bg-white" role="img" aria-label="Instagram QR code" shapeRendering="crispEdges"><path d={d} fill="#000"/></svg>
      <span className="underline">Follow us @krive_handloom</span></a>
    <p className="text-center text-xs">{bill.paid?'Paid online':'Preview · not a payment receipt'}</p></div>;
}
