import * as T from 'three';
import type {Saree} from '../data/sarees';
const N=1024;
type C=CanvasRenderingContext2D;
export function silkTextures(s:Saree){
  const cv=Array.from({length:4},()=>{const c=document.createElement('canvas');c.width=c.height=N;return c});
  const [col,hgt,met,rgh]=cv.map(c=>c.getContext('2d',{willReadFrequently:true})!);
  const rect=(c:C,f:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  rect(col,s.base,0,0,N,N);rect(hgt,'#777',0,0,N,N);rect(met,'#111',0,0,N,N);rect(rgh,'#888',0,0,N,N);
  for(let i=0;i<N;i+=4){rect(col,'#ffffff10',0,i,N,1);rect(col,'#0000001c',i,0,1,N);rect(hgt,'#999',0,i,N,2);rect(hgt,'#55555588',i,0,2,N)}
  /* every zari shape is painted into all four maps: colour, raised height, metal, smooth */
  const zari=(draw:(c:C)=>void,color=s.zari)=>([[col,color],[hgt,'#ddd'],[met,'#eee'],[rgh,'#444']] as const).forEach(([c,f])=>{c.fillStyle=c.strokeStyle=f;c.lineWidth=3;c.beginPath();draw(c)});
  const dot=(x:number,y:number,r:number)=>zari(c=>{c.arc(x,y,r,0,7);c.fill()});
  const tri=(x:number,y:number,w:number,h:number)=>zari(c=>{c.moveTo(x-w/2,y);c.lineTo(x,y+h);c.lineTo(x+w/2,y);c.fill()});
  const petal=(x:number,y:number,a:number,r:number)=>zari(c=>{c.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r,r,r/2.6,a,0,7);c.fill()});
  const w=s.weave,gap=82+(w%5)*14;
  for(let y=300,row=0;y<690;y+=gap,row++)for(let x=170+(row%2)*gap/2;x<870;x+=gap){
    if(w===5){rect(col,s.zari+'99',120,y,784,4);break}
    if(w===6){rect(col,s.accent,x,290,5,420);rect(col,s.accent,120,y,784,5);continue}
    if(w===0||w===7)for(let k=0;k<5;k++)petal(x,y,Math.PI+k*Math.PI/4,11);
    else if(w===1){zari(c=>{c.arc(x,y,13,0,5);c.quadraticCurveTo(x+26,y-32,x+4,y-28);c.fill()});dot(x+20,y-22,4)}
    else if(w===4||w===9)zari(c=>{c.moveTo(x,y-17);c.lineTo(x+12,y);c.lineTo(x,y+17);c.lineTo(x-12,y);c.closePath();c.stroke();c.fillRect(x-3,y-3,6,6)});
    else if(w===3){dot(x,y,5);for(let k=0;k<6;k++)dot(x+Math.cos(k)*13,y+Math.sin(k)*13,2.5)}
    else for(let k=0;k<(w===8?8:4);k++)petal(x,y,k*Math.PI/(w===8?4:2),8);
  }
  const band=(y:number,h:number)=>{rect(col,s.accent,0,y,N,h);zari(c=>{c.fillRect(0,y,N,7);c.fillRect(0,y+h-7,N,7)});
    for(let x=0;x<N;x+=44){
      if(s.weave===3||s.border===2)zari(c=>{c.arc(x+22,y+h-7,22,Math.PI,0);c.fill()});
      else if(s.border===1){for(let k=0;k<5;k++)petal(x+22,y+h*.6,Math.PI+k*Math.PI/4,13)}
      else{tri(x+22,y+7,40,h*.38);tri(x+22,y+h-7,40,-h*.38)}
      dot(x,y+h/2,6)}};
  for(const x of [0,904]){rect(col,s.accent,x,0,120,N);zari(c=>{c.fillRect(x+6,0,6,N);c.fillRect(x+108,0,6,N)});
    for(let y=0;y<N;y+=34){tri(x+60,y,44,22);dot(x+28,y+16,5);dot(x+92,y+16,5)}}
  band(720,120);
  for(let i=0,y=20;i<9;i++){const h=i%3?7:24;zari(c=>c.fillRect(0,y,N,h));y+=h+(i%3?12:22)}
  for(let x=30;x<N;x+=64){tri(x,278,44,-48);dot(x,215,7)}
  band(880,70);
  const src=hgt.getImageData(0,0,N,N).data,out=col.createImageData(N,N),d=out.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,at=(a:number,b:number)=>src[(((y+b+N)%N)*N+(x+a+N)%N)*4];
    d[i]=128+(at(-1,0)-at(1,0))*.6;d[i+1]=128+(at(0,1)-at(0,-1))*.6;d[i+2]=235;d[i+3]=255}
  hgt.putImageData(out,0,0);
  const tex=cv.map(c=>{const t=new T.CanvasTexture(c);t.anisotropy=4;return t});
  tex[0].colorSpace=T.SRGBColorSpace;
  return {map:tex[0],normalMap:tex[1],metalnessMap:tex[2],roughnessMap:tex[3]};
}
