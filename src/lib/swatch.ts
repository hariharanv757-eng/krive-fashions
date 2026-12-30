const cache=new Map<string,string>();
const PAL:Record<string,[string,string,string]>={Kanchipuram:['#641423','#C9A255','#1B5A3F'],Banarasi:['#124E5B','#E8C45C','#1F305E'],Organza:['#C98F99','#F2EEE4','#B86B77'],Cotton:['#F1EADA','#8A6A2F','#B08A3C']};
/* part: 0 close-up yarn, 1 border, 2 pallu */
export function swatch(kind:string,part:number){
  const k=kind+part;let u=cache.get(k);if(u)return u;
  const c=document.createElement('canvas');c.width=360;c.height=96;const g=c.getContext('2d')!,[base,zari,acc]=PAL[kind];
  g.fillStyle=base;g.fillRect(0,0,360,96);
  const sheer=kind==='Organza',cotton=kind==='Cotton',s=part?4:9;
  for(let y=0;y<96;y+=s)for(let x=0;x<360;x+=s){g.fillStyle=((x+y)/s)%2?'#ffffff30':sheer?'#ffffff08':'#0003';g.fillRect(x,y,s-1,cotton?s-2+((x*7+y*13)%3):s-1)}
  g.fillStyle=g.strokeStyle=zari;
  if(cotton){for(let y=12;y<96;y+=part===1?14:30)g.fillRect(0,y,360,part===1?6:3);if(part===2)for(let x=20;x<360;x+=36)g.fillRect(x,0,5,96)}
  else if(part===1){g.fillStyle=acc;g.fillRect(0,26,360,70);g.fillStyle=zari;g.fillRect(0,26,360,5);g.fillRect(0,88,360,5);
    for(let x=0;x<380;x+=30){g.beginPath();if(sheer)g.arc(x,26,15,Math.PI,0);else{g.moveTo(x-14,88);g.lineTo(x,52);g.lineTo(x+14,88)}g.fill()}}
  else for(let x=30,n=0;x<360;x+=part?52:90,n++){const y=n%2?32:64;
    for(let p=0;p<(kind==='Banarasi'?8:4);p++){const a=p*Math.PI/(kind==='Banarasi'?4:2);g.beginPath();g.ellipse(x+Math.cos(a)*11,y+Math.sin(a)*11,9,4,a,0,7);sheer?g.stroke():g.fill()}
    if(part===2){g.fillRect(x-26,4,52,4);g.fillRect(x-26,88,52,4)}}
  u=c.toDataURL();cache.set(k,u);return u;
}
