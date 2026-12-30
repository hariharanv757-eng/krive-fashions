import {db,PREVIEW} from '../lib/supabase';
import {SAMPLES,samplesOn} from './samples';
export type Saree={id:string;en:string;ta:string;cat:string;price:number;base:string;zari:string;accent:string;weave:number;border:number;stock:boolean;img:string;cutout:string;extras:string[];voice:string;note:[string,string]};
/* decorative weave for the story only; not a product */
export const HERO:Saree={id:'hero',en:'KRIVE silk',ta:'KRIVE பட்டு',cat:'Kanchipuram',price:0,base:'#641423',zari:'#C9A255',accent:'#1F1814',weave:0,border:0,stock:false,img:'',cutout:'',extras:[],voice:'',note:['','']};
export const SAREES:Saree[]=[];
export let loadFailed=false;
export type Look=Pick<Saree,'base'|'zari'|'accent'>;
export const VARIANTS:Record<string,Look[]>={};
export const COLORS=['#641423','#124E5B','#1B5A3F','#1F305E','#D8C48F','#B86B77'];
export const ZARI=['#C9A255','#E8C45C','#C8804A','#C9CDD3'];
export const rupee=(n:number)=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2});
export const NAMES:Record<string,[string,string]>={'#641423':['Maroon','மெரூன்'],'#124E5B':['Peacock teal','மயில் நீலம்'],'#8E1B27':['Crimson','குங்குமச் சிவப்பு'],'#B86B77':['Lotus rose','தாமரை ரோஜா'],'#EDE2C8':['Ivory','தந்தம்'],'#F1EADA':['Cotton ivory','பருத்தி வெண்மை'],'#B8860B':['Mustard','கடுகு மஞ்சள்'],'#1F305E':['Royal indigo','ராஜ நீலம்'],'#1B5A3F':['Emerald','மரகதப் பச்சை'],'#363A40':['Charcoal','கரி சாம்பல்'],'#3B1F4A':['Plum','ஊதா'],'#8FA89A':['Sage','இளம் பச்சை'],'#5A1746':['Wine','திராட்சை']};
export const keyOf=(s:Saree)=>{const n=(VARIANTS[s.id]?.findIndex(v=>v.base===s.base)??-1)+1;return n?`${s.id}:${n}`:s.id};
export const fromKey=(k:string):Saree|undefined=>{const [id,n]=k.split(':'),s=SAREES.find(x=>x.id===id);return s&&n?{...s,...VARIANTS[id]?.[+n-1]}:s};

export const safeUrl=(u:unknown)=>typeof u==='string'&&/^(https?:\/\/|data:(image|audio)\/)/i.test(u)?u:'';
export async function loadCatalog(){
  const data:any[]=[];
  for(let at=0;at<1000;at+=200){ // newest 1000, in pages
    const page=await db.from('sarees').select('*').order('created_at',{ascending:false}).range(at,at+199);
    if(page.error){loadFailed=true;return}
    data.push(...page.data);if(PREVIEW||page.data.length<200)break}
  const sample=PREVIEW&&samplesOn();
  if(sample){VARIANTS['sample-1']=[{base:'#1F305E',zari:'#C9A255',accent:'#641423'},{base:'#1B5A3F',zari:'#E8C45C',accent:'#641423'}];VARIANTS['sample-2']=[{base:'#641423',zari:'#E8C45C',accent:'#124E5B'}]}
  SAREES.push(...[...data,...(sample?SAMPLES:[])].map((r):Saree=>({...HERO,id:r.id,en:r.name_en,ta:r.name_ta,cat:r.category,price:Number(r.price),base:NAMES[r.color]?r.color:'#641423',stock:r.in_stock,
    img:safeUrl(r.main_image_url),cutout:safeUrl(r.rack_cutout_url),extras:(r.extra_image_urls as unknown[]).map(safeUrl).filter(Boolean),voice:safeUrl(r.voice_note_url),note:[r.description_en??'',r.description_ta??'']})));
}
