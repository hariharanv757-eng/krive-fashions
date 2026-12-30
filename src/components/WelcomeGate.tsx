import {Crest} from './Navbar';
export default function WelcomeGate({pick}:{pick:(ta:boolean)=>void}){
  return <div role="dialog" aria-label="Choose language · மொழியைத் தேர்ந்தெடுங்கள்" className="fixed inset-0 z-50 grid place-items-center bg-[#FBF8F3]/35 p-4">
    <div className="card w-full max-w-sm p-8 text-center"><div className="flex justify-center"><Crest size={72}/></div>
      <h1 className="mt-4 text-3xl">KRIVE FASHIONS</h1><p className="mt-1">வணக்கம் · Welcome</p>
      <div className="mt-6 grid grid-cols-2 gap-3"><button className="btn gold" onClick={()=>pick(true)}>தமிழ்</button><button className="btn dark" onClick={()=>pick(false)}>English</button></div></div></div>;
}
