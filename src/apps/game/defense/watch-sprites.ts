// New roster sheets use stable collection keys, not the six classic skill IDs.
// The atlas is baked once into 8 aligned 224px cells; no canvas preprocessing.
import {defenders,pads,type Watch} from '../../../modules/defense'

const sheets=import.meta.glob<string>('./hero-sprites/*.webp',{eager:true,import:'default'})
export function rosterSheet(i:number){
 const key=defenders[i]?.key
 return key?sheets['./hero-sprites/'+key+'.webp']:undefined
}
export function rosterMotion(){
 const sides=new WeakMap<object,number>()
 function pose(run:Watch,pos:number){
  const w=run.world,p=w.units[pos]
  if(!p)return
  const sheet=rosterSheet(p.i)
  if(!sheet)return
  const pad=pads[pos],side=sides.get(p)??1
  if(w.phase!=='fight')return {sheet,frame:0,side}
  if(defenders[p.i].key==='R-03'){
   // Enni's aura is continuous. A short gesture every four seconds
   // points to the same first recipient as the simulation.
   const ally=run.nearestAlly(pos)
   if(ally<0)return {sheet,frame:0,side}
   const facing=pads[ally].x<pad.x?-1:1
   sides.set(p,facing)
   const phase=w.t%80
   return {sheet,frame:phase<24?Math.floor(phase/3):0,side:facing}
  }
  const age=w.t-p.last
  if(age>=0&&age<=8){
   // Release is frame 3; subsequent frames restore the idle stance.
   // Use the actual attack line, even when the target died on this tick.
   const line=w.lines.find(l=>l.age===age&&l.x===pad.x&&l.y===pad.y-50&&l.tx!==undefined)
   const facing=line?(line.tx!<pad.x?-1:1):side
   sides.set(p,facing)
   return {sheet,frame:Math.min(7,3+Math.floor(age/2)),side:facing}
  }
  if(p.wait<=5){
   const target=w.enemies.find(e=>e.hp>0&&Math.hypot(e.x-pad.x,e.y-pad.y)<=run.range(p.i,p)+40)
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
