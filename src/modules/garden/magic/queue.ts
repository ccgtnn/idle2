import type {Grove,Order,Plant} from './model'
import {legend} from './legends'
import {compatible} from './rare'
import {limit} from './catalog'
import {recipes,brewMs,research} from './formula'

export const places=5
export const occupied=(s:Grove)=>s.queue.length+Number(!!s.job)
// Negative values link a reserved harvest to its source even in the nursery.
export const portions=(o:Order)=>o.wing<0||o.id===o.wing?1:2
const source=(s:Grove,tag:number)=>[...s.beds,...s.stock].find(p=>p?.hold===tag)
export const pending=(s:Grove,id:number)=>(s.job?.id===id?s.job.amount:0)+
 s.queue.reduce((n,o)=>n+(o.id===id?portions(o):0),0)

export function forecast(s:Grove){
 const brews=s.brews.slice()
 let ready=s.job?.ready??s.clock
 if(s.job)brews[s.job.id]++
 const rows=s.queue.map(order=>{
  const grade=research({brews}).level
  brews[order.id]++
  ready+=brewMs(s,order.id)
  return {order,grade,ready,amount:portions(order)}
 })
 return {rows,ready,level:research({brews}).level}
}
export function room(s:Grove,orders:Order[]){
 const counts=s.brews.slice(),stock=s.bottles.slice()
 function add(id:number,grade:number,n:number){
  const k=id*5+grade
  stock[k]+=n
  return ++counts[id]<=limit&&stock[k]<=limit
 }
 if(s.job&&!add(s.job.id,s.job.grade,s.job.amount))return false
 for(const o of orders)if(!add(o.id,research({brews:counts}).level,portions(o)))return false
 return true
}
export function canStart(s:Grove,id:number,amount:1|2=1){
 if(!Number.isInteger(id)||!recipes[id]||occupied(s)>=places)return false
 const count=s.queue.filter(o=>o.id===id).length+Number(s.job?.id===id)
 if(s.brews[id]+count>=limit)return false
 if(s.bottles.slice(id*5,id*5+5).every(x=>x<=limit-2*places))return true
 const plan=forecast(s)
 const grade=plan.level
 const used=plan.rows.reduce((n,r)=>n+(r.grade===grade&&r.order.id===id?r.amount:0),0)
 const current=s.job?.grade===grade&&s.job.id===id?s.job.amount:0
 return s.bottles[id*5+grade]+current+used+amount<=limit
}
export function possible(s:Grove,id:number,wing=id){
 if(!Number.isInteger(wing)||!(s.wings[wing]>0)||wing!==id&&!compatible(wing,id))return false
 const r=recipes[id]
 return canStart(s,id,wing===id?1:2)&&(!!legend(wing)||s.materials[r.a]>0&&s.materials[r.b]>0)
}
function begin(s:Grove,id:number,amount:1|2,start:number){
 s.job={id,grade:research(s).level,amount,ready:start+brewMs(s,id)}
}
export function brew(s:Grove,id:number,wing=id){
 if(!possible(s,id,wing))return false
 const r=recipes[id]
 if(!legend(wing)){
  s.materials[r.a]--
  s.materials[r.b]--
 }
 s.wings[wing]--
 if(s.job)s.queue.push({id,wing})
 else begin(s,id,wing===id?1:2,s.clock)
 return true
}
// For a mixed series account for ingredients shared by different recipes.
export function seriesCost(s:Grove,ids:number[]){
 const materials=s.materials.map(()=>0),wings=s.wings.map(()=>0)
 if(!ids.length||occupied(s)+ids.length>places)return null
 const orders=s.queue.slice()
 for(const id of ids){
  if(!Number.isInteger(id)||!recipes[id])return null
  const {a,b}=recipes[id]
  if(++materials[a]>s.materials[a]||++materials[b]>s.materials[b]||++wings[id]>s.wings[id])return null
  orders.push({id,wing:id})
 }
 return room(s,orders)?{materials,wings}:null
}
export function series(s:Grove,ids:number[]){
 const cost=seriesCost(s,ids)
 if(!cost)return false
 cost.materials.forEach((n,k)=>{if(n)s.materials[k]-=n})
 cost.wings.forEach((n,k)=>{if(n)s.wings[k]-=n})
 for(const id of ids){
  if(s.job)s.queue.push({id,wing:id})
  else begin(s,id,1,s.clock)
 }
 return true
}
export function batchSize(s:Grove,id:number){
 if(!possible(s,id))return 0
 const r=recipes[id]
 let n=Math.min(places-occupied(s),s.wings[id],s.materials[r.a],s.materials[r.b])
 while(n>1&&!seriesCost(s,Array(n).fill(id)))n--
 return n
}
export function batch(s:Grove,id:number,count:number){
 return Number.isInteger(count)&&count>0&&count<=places&&series(s,Array(count).fill(id))
}
export function fromSource(s:Grove,i:number){
 const p=s.beds[i]
 if(p?.gift!==2||p.hold||p.stored<4||!canStart(s,p.bloom))return false
 p.stored-=4
 if(p.next<=s.clock)p.next=s.clock+30000
 if(s.job){
  let tag=1
  while(s.queue.some(o=>o.wing===-tag))tag++
  p.hold=tag
  s.queue.push({id:p.bloom,wing:-tag})
 }else begin(s,p.bloom,1,s.clock)
 return true
}
export const storageCap=(p:Plant,cap:number)=>p.hold?Math.min(19,cap):cap
function release(s:Grove,o:Order,refund:boolean){
 if(o.wing<0){
  const p=source(s,-o.wing)
  if(!p)return false
  if(refund)p.stored+=4
  delete p.hold
 }else if(refund){
  if(legend(o.wing)){
   if(s.wings[o.wing]>=limit)return false
   s.wings[o.wing]++
   return true
  }
  const {a,b}=recipes[o.id]
  if(s.wings[o.wing]>=limit||s.materials[a]>=limit||s.materials[b]>=limit)return false
  s.wings[o.wing]++;s.materials[a]++;s.materials[b]++
 }
 return true
}
// Use identity, not a stale row number, when a tick races a tap.
export function cancel(s:Grove,order:Order){
 const i=s.queue.indexOf(order)
 if(i<0||!room(s,s.queue.filter(o=>o!==order))||!release(s,order,true))return false
 s.queue.splice(i,1)
 return true
}
export function earlier(s:Grove,order:Order){
 const i=s.queue.indexOf(order)
 if(i<1)return false
 const q=s.queue.slice()
 q[i]=q[i-1];q[i-1]=order
 if(!room(s,q))return false
 s.queue=q
 return true
}
export function bottle(s:Grove){
 let changed=false
 while(s.job&&s.job.ready<=s.clock){
  const {id,grade,amount,ready}=s.job
  s.bottles[id*5+grade]+=amount
  s.brews[id]++
  if(amount===2)s.twins[id]++
  const next=s.queue.shift()
  if(next){
   release(s,next,false)
   begin(s,next.id,portions(next),ready)
  }else s.job=null
  changed=true
 }
 return changed
}
