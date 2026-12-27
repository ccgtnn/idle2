import {buildings,products,sites,type Site} from './catalog'
import type {Farm} from './pasture'

export type Effect={kind:'water'|'goods'|'coins',x:number,y:number,icon:number}
export function activity(s:Farm,b:Site){
 if(b==='cart')return s.trip/90
 if(b==='well')return s.refill/40
 const job=s.jobs[b]
 return job?job.ticks/job.duration:0
}
export function snapshot(s:Farm){
 return {
  tick:s.tick,trip:s.trip,cage:s.cage,
  drops:s.drops.slice(),
  jobs:sites.flatMap(b=>s.jobs[b]?[{b,item:s.jobs[b]!.output}]:[])
 }
}
// Only accepted pickups and finished jobs travel to the store. Expired drops vanish.
export function changes(before:ReturnType<typeof snapshot>,s:Farm){
 const out:Effect[]=[]
 for(const d of before.drops){
  if(d.expires>s.tick&&!s.drops.includes(d))
   out.push({kind:'goods',icon:products[d.item][2],x:d.x,y:d.y})
 }
 if(before.cage&&!s.cage&&before.cage.end>s.tick){
  const c=before.cage
  out.push({kind:'goods',icon:products[c.kind][2],x:c.x,y:c.y})
 }
 for(const {b,item} of before.jobs){
  if(!s.jobs[b])out.push({kind:'goods',icon:products[item][2],x:buildings[b][2],y:buildings[b][3]})
 }
 if(before.trip&&!s.trip)out.push({kind:'coins',icon:14,x:84,y:15})
 return out
}
