import type {Grove,Plant} from '../model'
import {family,form,zeros} from '../catalog'
import {compatible} from '../rare'
import {count,mastered} from '../net/flight'
import {irrigate,recipes} from '../lab'
import {maxXP,points,pathOf,tier} from './effects'

export const affinity=(wing:number,id:number)=>wing===id||compatible(wing,id)
export const strength=(s:Grove,wing:number,id:number)=>1+Number(affinity(wing,id))+Number(mastered(s.net.best,wing))
export function preview(s:Grove,p:Plant,slot:number,wing:number){
 const id=Math.floor(slot/5),r=recipes[id]
 if(!Number.isInteger(slot)||!r||!Number.isInteger(wing)||wing<0||wing>=count||!form(p.id))return null
 const item=r.a===family(p.id)?r.b:r.a
 const path=pathOf(id),xp=points(p,path),rate=strength(s,wing,id),charges=3+slot%5
 const gain=Math.min(maxXP-xp,charges*rate)
 const ready=!p.charges&&gain>0&&s.bottles[slot]>0&&s.wings[wing]>0&&s.materials[item]>0
 return {id,item,path,xp,rate,charges,gain,ready}
}
export function infuse(s:Grove,i:number,slot:number,wing:number){
 const p=s.beds[i]
 if(!p)return false
 const mix=preview(s,p,slot,wing)
 if(!mix?.ready||!irrigate(s,i,slot))return false
 s.wings[wing]--
 s.materials[mix.item]--
 const c=p.care??={xp:zeros(3),active:0,wing:-1,rate:0,used:zeros(recipes.length)}
 c.used[mix.id]++
 c.wing=wing
 c.rate=mix.rate
 return true
}
const bounded=(v:number,max:number)=>Number.isInteger(v)&&v>=0&&v<=max
export function validCare(s:Grove,p:Plant){
 const c=p.care
 if(!c)return !Object.hasOwn(p,'care')
 if(!form(p.id)||Object.keys(c).sort().join(' ')!=='active rate used wing xp'||
  !Array.isArray(c.xp)||c.xp.length!==3||!c.xp.every(v=>bounded(v,maxXP))||
  !Array.isArray(c.used)||c.used.length!==recipes.length||!c.used.every(v=>bounded(v,maxXP))||
  !bounded(c.active,3)||(c.active?!tier(points(p,c.active)):c.xp.some(tier)))return false
 if(c.wing===-1){
  if(c.rate!==0)return false
 }else{
  if(!p.charges||!bounded(c.wing,count-1)||!s.caught[c.wing]||!c.used[p.tonic]||
   !Number.isInteger(c.rate)||c.rate<1+Number(affinity(c.wing,p.tonic))||c.rate>strength(s,c.wing,p.tonic))return false
 }
 // Every finished mixture has at least three portions. At most one is unfinished.
 const doses=zeros(3)
 c.used.forEach((v,k)=>doses[pathOf(k)-1]+=v)
 return doses.some(Boolean)&&doses.every((n,k)=>{
  const pending=c.rate&&pathOf(p.tonic)===k+1?1:0
  return n<=Math.ceil(maxXP/3)&&c.xp[k]>=Math.min(maxXP,(n-pending)*3)&&
   c.xp[k]<=(n-pending)*21+(pending?(7-p.charges)*c.rate:0)
 })
}
