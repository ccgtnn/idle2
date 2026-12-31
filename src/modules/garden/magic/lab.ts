import type {Grove} from './model'
import {limit} from './catalog'
export * from './formula'
export * from './queue'
export function oldest(s:Grove,id:number){
 return s.bottles.findIndex((v,k)=>v>0&&Math.floor(k/5)===id)
}
export function irrigate(s:Grove,i:number,k:number){
 const p=s.beds[i]
 if(!p||p.charges||!Number.isInteger(k)||!(s.bottles[k]>0))return false
 s.bottles[k]--
 p.tonic=Math.floor(k/5)
 p.charges=3+k%5
 s.watered=Math.min(limit,s.watered+1)
 return true
}
