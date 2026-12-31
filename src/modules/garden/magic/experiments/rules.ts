import type {Grove} from '../model'
import {bank,limit} from '../catalog'
import {cap} from '../traits'
import {storageCap} from '../queue'
import {compatible} from '../rare'
import {research} from '../formula'
import {count} from '../net/flight'
import {pairs,size,offset,slotOf,dose,useDose} from './catalog'
export const indexOfPair=(a:number,b:number)=>pairs.findIndex(p=>p.a===a&&p.b===b||p.a===b&&p.b===a)
export const affinity=(id:number,w:number)=>w===pairs[id].wing||compatible(w,pairs[id].wing)
export const runs=(s:Grove,id:number)=>s.experiments.made.slice(id*15,id*15+15).reduce((sum,n)=>sum+n,0)
export function plan(s:Grove,id:number,wing:number){
 const p=pairs[id]
 if(!p||!Number.isInteger(id)||!Number.isInteger(wing)||wing<0||wing>=count)return null
 const attempts=runs(s,id)
 const q=attempts===0?0:attempts>=2&&affinity(id,wing)?2:1
 const grade=research(s).level,slot=slotOf(id,q,grade)
 const ready=!!s.materials[p.a]&&!!s.materials[p.b]&&!!s.wings[wing]&&s.experiments.made[slot-offset]<limit
 return {attempts,q,slot,ready,sample:dose(slot)!}
}
export function experiment(s:Grove,id:number,wing:number){
 const result=plan(s,id,wing)
 if(!result?.ready)return false
 const {a,b}=pairs[id],k=result.slot-offset
 s.materials[a]--
 s.materials[b]--
 s.wings[wing]--
 s.experiments.made[k]++
 s.experiments.stock[k]++
 return true
}
export function growth(s:Grove,i:number,slot:number){
 const p=s.beds[i],sample=dose(slot)
 if(!p||sample?.mix===undefined||!s.experiments.stock[slot-offset])return 0
 const space=storageCap(p,cap(s,bank(i)))-p.stored
 return Math.max(0,Math.min(space,1+sample.mix%3))
}
export function feed(s:Grove,i:number,slot:number){
 const n=growth(s,i,slot)
 if(!n||!useDose(s,slot))return false
 s.beds[i]!.stored+=n
 s.watered=Math.min(limit,s.watered+1)
 return true
}
export function validExperiments(s:Grove,level:number){
 const e=s.experiments
 if(!e||Object.keys(e).sort().join(' ')!=='made reports stock'||![e.made,e.stock].every(a=>Array.isArray(a)&&a.length===size&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=limit)))return false
 for(let i=0;i<pairs.length;i++){
  let total=0
  for(let g=0;g<5;g++)for(let q=0;q<3;q++){
   const k=slotOf(i,q,g)-offset,n=e.made[k]
   if(e.stock[k]>n||n&&g>level)return false
   if(!n)continue
   if(q===0&&(total||n!==1)||q>0&&total<q)return false
   if(q===2&&!s.caught.slice(0,count).some((v,w)=>v&&affinity(i,w)))return false
   total+=n
  }
 }
 return true
}
