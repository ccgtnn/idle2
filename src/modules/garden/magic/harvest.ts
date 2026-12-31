import {rank,nurture} from './care/effects'
import {hive,eye} from './secrets'
import {waterBonus} from './evolution'
import {neighbours} from './journal'
import {bank,family,limit} from './catalog'
import type {Grove,Plant} from './model'
import {cap,element,has,rooted} from './traits'
import {storageCap} from './queue'

export const interval=30000
export const tonicBonus=(p:Plant)=>waterBonus(p,p.tonic)
export const amberYield=(p:Plant,n=p.stored)=>p.mutation===hive?2*n:0
export function available(p:Plant){
 if(p.gift===2)return 0
 if(!p.reserve)return p.stored
 // Even one normal harvest could consume the Eye's last charge.
 if(p.mutation===eye&&p.charges&&!p.care?.rate)return 0
 return Math.max(0,p.stored-2)
}

export function setReserve(s:Grove,i:number,on:boolean){
 const p=s.beds[i]
 if(!p?.mutation||p.gift!==1||!!p.reserve===on)return false
 if(on)p.reserve=true
 else delete p.reserve
 return true
}

function value(s:Grove,i:number,p:Plant,n:number){
 const partner=s.journal.active===0&&element(p)&&neighbours(i).some(j=>{
  const q=s.beds[j]
  return q&&element(q)&&element(q)!==element(p)
 })
 return amberYield(p,n)+n*(1+rank(p,1)+(partner?1:0)+rooted(s,i)+(has(p,'yield')?2:0))+Math.min(n,p.charges)*tonicBonus(p)
}
export function yieldAt(s:Grove,i:number){
 const p=s.beds[i]
 return p?value(s,i,p,p.stored):0
}

// Use the same order for preview and payment. The secondary amber reward must fit too.
function credit(s:Grove,i:number,p:Plant,n:number,materials:number[]){
 const k=family(p.id),extra=k===3?0:amberYield(p,n),amount=value(s,i,p,n)-extra
 if(materials[k]+amount>limit||materials[3]+extra>limit)return 0
 materials[k]+=amount
 materials[3]+=extra
 return amount+extra
}
function collect(s:Grove,i:number,p:Plant,n:number){
 if(!n||!credit(s,i,p,n,s.materials))return false
 nurture(p,n)
 p.charges=Math.max(0,p.charges-n)
 if(!p.charges)p.tonic=-1
 if(p.stored>=storageCap(p,cap(s,bank(i)))||p.next<=s.clock)p.next=Math.max(p.next,s.clock+interval)
 p.stored-=n
 return true
}
// A deliberate individual harvest always takes the full crop.
export function gather(s:Grove,i:number){
 const p=s.beds[i]
 return !!p&&collect(s,i,p,p.stored)
}
export function bulkPreview(s:Grove){
 const materials=s.materials.slice()
 const byBed=s.beds.map(()=>0)
 let reserved=0,blocked=0
 s.beds.forEach((p,i)=>{
  if(!p)return
  const n=available(p)
  if(p.reserve)reserved+=p.stored-n
  if(!n)return
  byBed[i]=credit(s,i,p,n,materials)
  if(!byBed[i])blocked++
 })
 const gains=materials.map((v,k)=>v-s.materials[k])
 return {gains,byBed,total:gains.reduce((a,b)=>a+b,0),reserved,blocked}
}
export function gatherAll(s:Grove){
 let ok=false
 s.beds.forEach((p,i)=>{
  if(p&&collect(s,i,p,available(p)))ok=true
 })
 return ok
}
