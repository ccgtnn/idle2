// New roster sheets use stable collection keys, not the six classic skill IDs.
// The atlas is baked once into 8 aligned 224px cells; no canvas preprocessing.
import {defenders,pads,onRoad,end,type Watch} from '../../../modules/defense'

const sheets=import.meta.glob<string>('./hero-sprites/*.webp',{eager:true,import:'default'})
export function rosterSheet(i:number){
 const key=defenders[i]?.key
 return key?sheets['./hero-sprites/'+key+'.webp']:undefined
}
const gateX=onRoad(end).x
export function rosterMotion(beat:()=>number=()=>0){
 const sides=new WeakMap<object,number>()
 const gestures=new WeakMap<object,{at:number,start:number,offset:number,done?:boolean}>()
 function pose(run:Watch,pos:number){
  const w=run.world,p=w.units[pos]
  if(!p)return
  const sheet=rosterSheet(p.i)
  if(!sheet)return
  const pad=pads[pos],side=sides.get(p)??1
  const key=defenders[p.i].key
  if(key==='R-06'||key==='R-08'||key==='SSR-24'){
   // Passive gestures use actual repair/payout events, never enemy proximity.
   // Continue through the wave break; the existing beat clock freezes on pause.
   const repair=key!=='R-08',facing=repair&&gateX<pad.x?-1:1
   const at=repair?p.repairAt:p.goldAt,age=at===undefined?-1:w.clock-at
   if(at!==undefined&&age>=0&&age<24&&!(repair&&w.phase==='won')&&w.phase!=='lost'){
    let event=gestures.get(p)
    if(event?.at!==at||!event.done){
     const uiBeat=beat()
     if(!event||event.at!==at){
      event={at,start:uiBeat,offset:Math.floor(age/3)}
      gestures.set(p,event)
     }
     const frame=Math.max(Math.floor(age/3),event.offset+Math.max(0,uiBeat-event.start))
     if(frame<8)return {sheet,frame,side:facing}
     event.done=true
    }
   }
   if(key!=='SSR-24'||w.phase!=='fight')return {sheet,frame:0,side:facing}
   const rank=p.l[1],recently=rank>=2&&w.lastLeak!==undefined&&w.clock<w.lastLeak+80
   if(!rank||(!recently&&w.lives>=(rank>=5?21:rank>=3?16:10)))return {sheet,frame:0,side}
  }
  if(w.phase!=='fight')return {sheet,frame:0,side}
  if(key==='SSR-16'){
   // The mirror moves only when a real borrowed shot or acid deflection occurs.
   const age=p.mirrorAt===undefined?-1:w.clock-p.mirrorAt
   if(age>=0&&age<15&&p.mirrorX!==undefined){
    const facing=p.mirrorX<pad.x?-1:1
    sides.set(p,facing)
    return {sheet,frame:3+Math.floor(age/3),side:facing}
   }
   return {sheet,frame:0,side}
  }
  if(key==='SSR-13'){
   // Each real resonance releases, including repeats after the enemy group moves.
   // A repeated pulse is not a new attack or cooldown.
   const age=p.pulseAt===undefined?-1:w.clock-p.pulseAt
   if(age>=0&&age<10){
    const facing=p.pulseX===undefined?side:p.pulseX<pad.x?-1:1
    sides.set(p,facing)
    return {sheet,frame:3+Math.floor(age/2),side:facing}
   }
   if(p.wait<=5){
    const range=run.range(p.i,p)
    const target=w.enemies.find(e=>e.hp>0&&Math.hypot(e.x-pad.x,e.y-pad.y)<=range)
    if(target){
     const facing=target.x<pad.x?-1:1
     sides.set(p,facing)
     return {sheet,frame:p.wait>2?1:2,side:facing}
    }
   }
   return {sheet,frame:0,side}
  }
  if(key==='SSR-06'){
   // Marking is a continuous aura; only newly assigned marks gesture.
   const age=p.markAt===undefined?-1:w.clock-p.markAt
   if(age>=0&&age<15&&p.markX!==undefined){
    const facing=p.markX<pad.x?-1:1
    sides.set(p,facing)
    return {sheet,frame:3+Math.floor(age/3),side:facing}
   }
   return {sheet,frame:0,side}
  }
  if(key==='SR-09'||key==='SSR-08'){
   // Trap stocks can be full, or a new trap can trigger instantly.
   // Only a successful placement releases the throw animation.
   const age=p.trapAt===undefined?-1:w.clock-p.trapAt
   if(age>=0&&age<10&&p.trapX!==undefined){
    const facing=p.trapX<pad.x?-1:1
    sides.set(p,facing)
    return {sheet,frame:3+Math.floor(age/2),side:facing}
   }
   if(p.wait<=5){
    const x=key==='SSR-08'?run.bridaAim(pos):run.honeyAim(pos)
    if(x!==undefined){
     const facing=x<pad.x?-1:1
     sides.set(p,facing)
     return {sheet,frame:p.wait>2?1:2,side:facing}
    }
   }
   return {sheet,frame:0,side}
  }
  if(key==='SR-07'||key==='SR-08'){
   // Actual cleanse or acid prevention releases on frame 3; tea aura is continuous.
   const age=p.cleanAt===undefined?-1:w.clock-p.cleanAt
   if(age>=0&&age<15&&p.cleanTo!==undefined&&pads[p.cleanTo]){
    const facing=pads[p.cleanTo].x<pad.x?-1:1
    sides.set(p,facing)
    return {sheet,frame:3+Math.floor(age/3),side:facing}
   }
   if(key==='SR-08'||!p.l[1])return {sheet,frame:0,side}
  }
  if(key==='R-03'||key==='R-04'||key==='SR-07'||key==='SSR-14'||key==='SSR-24'){
   // Continuous auras: gesture every four seconds at an eligible recipient.
   const ally=run.nearestAlly(pos,Math.floor(w.t/80))
   if(ally<0)return {sheet,frame:0,side}
   const facing=pads[ally].x<pad.x?-1:1
   sides.set(p,facing)
   const phase=w.t%80
   return {sheet,frame:phase<24?Math.floor(phase/3):0,side:facing}
  }
  const age=w.t-p.last
  const frameStep=key==='SR-02'?1:2
  if(age>=0&&age<=4*frameStep){
   // Release is frame 3; subsequent frames restore the idle stance.
   // Use the actual attack line, even when the target died on this tick.
   const line=w.lines.find(l=>l.age===age&&l.x===pad.x&&l.y===pad.y-50&&l.tx!==undefined)
   const aimedX=key==='SR-10'?p.tailX:key==='SR-11'?p.bellX:key==='SR-12'?p.pollenX:key==='SSR-04'?p.harpoonX:key==='SSR-05'?p.daggerX:key==='SSR-09'?p.sabreX:key==='SSR-10'?p.sniperX:undefined
   const facing=aimedX!==undefined?(aimedX<pad.x?-1:1):line?(line.tx!<pad.x?-1:1):side
   sides.set(p,facing)
   return {sheet,frame:Math.min(7,3+Math.floor(age/frameStep)),side:facing}
  }
  if(p.wait<=5){
   const range=run.range(p.i,p)
   const near=(e:(typeof w.enemies)[number])=>e.hp>0&&Math.hypot(e.x-pad.x,e.y-pad.y)<=range
   let preferred=key==='SR-02'?w.enemies.find(e=>(e.k===1||e.k===5)&&near(e))
    :key==='SR-04'?w.enemies.find(e=>e.k===2&&near(e)):undefined
   if(key==='SR-11'||key==='SSR-05')preferred=w.enemies.find(e=>(e.k===4||e.k===5||e.brood)&&near(e))
   if(key==='SSR-05'&&!preferred)preferred=w.enemies.find(e=>e.shield&&near(e))
   // Brina's engine prioritizes maximum health, not remaining health.
   if(key==='SR-06')for(const e of w.enemies)if(near(e)&&(!preferred||e.max>preferred.max))preferred=e
   // Safira selects the lowest health fraction (keep first on ties).
   if(key==='SSR-10')for(const e of w.enemies)if(near(e)&&(!preferred||e.hp/e.max<preferred.hp/preferred.max))preferred=e
   const target=preferred??((key==='SR-02'||key==='SR-04'||key==='SR-10'||key==='SR-11'||key==='SR-12'||key==='SSR-04'||key==='SSR-05'||key==='SSR-09'||key==='SSR-10')?w.enemies.find(near):undefined)
    ??(key==='SR-10'||key==='SR-11'||key==='SR-12'||key==='SSR-04'||key==='SSR-05'||key==='SSR-09'||key==='SSR-10'?undefined:w.enemies.find(e=>e.hp>0&&Math.hypot(e.x-pad.x,e.y-pad.y)<=range+40))
   if(target){
    const facing=target.x<pad.x?-1:1
    sides.set(p,facing)
    return {sheet,frame:p.wait>2?1:2,side:facing}
   }
  }
  return {sheet,frame:0,side}
 }
 return {pose}
}
