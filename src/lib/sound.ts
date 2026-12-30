let ctx:AudioContext|undefined,on=false;
export const setSound=(v:boolean)=>{on=v;if(v){ctx??=new AudioContext();void ctx.resume();play('bell')}};
export function play(kind:'click'|'bell'|'silk'){
  if(!on||!ctx)return;const t=ctx.currentTime,g=ctx.createGain();g.connect(ctx.destination);
  const len=kind==='bell'?1.4:kind==='silk'?.35:.08;
  g.gain.setValueAtTime(kind==='silk'?.04:.09,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  if(kind==='silk'){const b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=b;f.type='highpass';f.frequency.value=3500;s.connect(f).connect(g);s.start();return}
  for(const hz of kind==='bell'?[880,1318,2217]:[210]){const o=ctx.createOscillator();o.frequency.value=hz;o.connect(g);o.start();o.stop(t+len)}
}
