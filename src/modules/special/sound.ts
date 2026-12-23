// Created by the standalone UI on the first gesture. No files or network.
export function terminalAudio(){
 let context:AudioContext|undefined
 let noise:AudioBuffer|undefined
 return (tab:boolean)=>{
  try{
   const ctx=context??=new AudioContext()
   if(ctx.state!=='running')void ctx.resume().catch(()=>{})
   const now=ctx.currentTime
   function envelope(delay:number,peak:number,length:number){
    const t=now+delay
    const gain=ctx.createGain()
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(peak,t+.003)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    gain.connect(ctx.destination)
    return gain
   }
   function tone(hz:number,end:number,delay:number,length:number,level:number){
    const osc=ctx.createOscillator()
    osc.type='triangle'
    osc.frequency.setValueAtTime(hz,now+delay)
    osc.frequency.exponentialRampToValueAtTime(end,now+delay+length)
    osc.connect(envelope(delay,level,length))
    osc.start(now+delay);osc.stop(now+delay+length)
   }
   if(!noise){
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.14),ctx.sampleRate)
    const samples=noise.getChannelData(0)
    let seed=72
    for(let i=0;i<samples.length;i++){
     seed=seed*16807%2147483647
     samples[i]=seed/1073741824-1
    }
   }
   const burst=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   burst.buffer=noise
   filter.type='bandpass'
   filter.frequency.value=tab?1800:3100
   burst.connect(filter).connect(envelope(0,tab ? .095:.065,tab ? .13:.025))
   burst.start(now);burst.stop(now+(tab ? .14:.03))
   tone(460,115,0,.044,.075)
   if(tab){
    tone(710,1050,.012,.075,.067)
    tone(1270,1230,.065,.096,.053)
   }else tone(1180,920,.006,.046,.052)
  }catch{ /* Audio can be unavailable in embedded previews. */ }
 }
}
