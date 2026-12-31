import type {Grove} from '../model'
import {limit} from '../catalog'
import {visitors} from '../traps'
import {rounds,count,grade,pattern,price,hits,yieldOf,type Session} from './flight'

export function startNet(s:Grove,side:number,wing:number,bait:number){
 if(s.net.run||![0,1].includes(side)||![0,1].includes(bait)||!Number.isInteger(wing)||
  wing<0||wing>=count||!visitors(s,side).includes(wing)||s.wings[wing]>=limit)return false
 const cost=price(wing,bait)
 if(s.materials[cost.item]<cost.amount)return false
 s.materials[cost.item]-=cost.amount
 s.net.run={side,wing,bait,marks:[]}
 return true
}
// Reject stale presses from a previous flight or a previously opened save.
export function cast(s:Grove,session:Session,attempt:number,elapsed:number){
 const run=s.net.run
 if(!run||session!==run||run.marks.length!==attempt||attempt>=rounds||!Number.isFinite(elapsed)||elapsed<0)return false
 const {wing,bait}=run
 const result=grade(pattern(wing,bait,attempt),elapsed)
 const n=yieldOf(bait,result)
 if(s.wings[wing]+n>limit)return false
 run.marks.push(result)
 if(n){
  s.caught[wing]=true
  s.wings[wing]+=n
 }
 s.net.best[wing]=Math.max(s.net.best[wing],hits(run))
 return true
}
export function closeNet(s:Grove,session:Session){
 if(s.net.run!==session||!session)return false
 s.net.run=null
 return true
}
const fields=(x:object,names:string)=>!!x&&Object.keys(x).sort().join(' ')===names
export function validNet(s:Grove){
 const n=s.net
 if(!fields(n,'best run')||!Array.isArray(n.best)||n.best.length!==count||
  !n.best.every((k,i)=>Number.isInteger(k)&&k>=0&&k<=rounds&&(!k||s.caught[i])))return false
 const r=n.run
 return r===null||fields(r,'bait marks side wing')&&[0,1].includes(r.bait)&&[0,1].includes(r.side)&&
   Number.isInteger(r.wing)&&r.wing>=0&&r.wing<count&&Array.isArray(r.marks)&&r.marks.length<=rounds&&
   r.marks.every(m=>[0,1,2].includes(m))&&hits(r)<=n.best[r.wing]
}
