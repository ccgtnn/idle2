import {lure,lures} from './studies/bait'
import {rank} from './care/effects'
import {mastered} from './net/flight'
import {artFor} from './wings/catalog'
import {attracts,species,wingNames} from './rare'
import {sail} from './secrets'
import {extraCatch} from './evolution'
import {paired} from './pairs'
import {limit} from './catalog'
import type {Grove,Cage} from './model'
import {sameSide, element, has} from './traits'
export const capacity=(c:Cage)=>c.level*3
export const full=(c:Cage)=>c.catches.length>=capacity(c)
export function visitors(s:Grove,side:number){
 const plants=sameSide(s,side)
 if(!plants.length)return []
 // Each mutation contributes to the rotation. A meadow always has a common visitor.
 return [...plants.map(p=>artFor(p.skill)?.wing??-1).filter(n=>n>=0),...plants.map(attracts).filter(n=>n>=0),...paired(s,side),...plants.map(p=>p.bloom).filter(Boolean),...plants.map(element).filter(Boolean),0]
}
export function nextWing(s:Grove,side:number){
 const c=s.cages[side]
 if(c.bait!==undefined)return lure(s,c.bait)?.wing??-1
 const pool=visitors(s,side)
 if(c.target!==-1)return pool.includes(c.target)?c.target:-1
 return pool.length?pool[c.cursor%pool.length]:-1
}
export function flight(s:Grove,side:number){
 const e=nextWing(s,side)
 if(s.cages[side].bait!==undefined)return {e,delay:baitDelay(s.cages[side]),count:1}
 const meadow=sameSide(s,side),moon=meadow.some(p=>p.mutation===sail)
 const drawn=meadow.filter(p=>element(p)===e)
 const delay=(species(e)?2:1)*(19000-s.cages[side].level*3000)/(drawn.some(p=>has(p,'lure'))?2:1)*(moon ? 0.75 : 1)*(mastered(s.net.best,e) ? 0.8 : 1)
 const scent=drawn.reduce((best,p)=>Math.max(best,rank(p,2)),0)
 return {e,delay,count:scent+(moon&&species(e)?1:0)+(drawn.some(p=>has(p,'double'))?2:1)+(s.journal.active===3?1:0)+(extraCatch(s,side,e)?1:0)}
}
export function schedule(s:Grove,side:number){
 const c=s.cages[side]
 if(c.target!==-1&&!visitors(s,side).includes(c.target))c.target=-1
 if(c.bait!==undefined)return
 const {e,delay}=flight(s,side)
 c.next=e<0||full(c)?0:s.clock+delay
}
export function aim(s:Grove,side:number,id:number){
 const c=s.cages[side]
 if(!c||c.bait!==undefined||id===c.target||id!==-1&&!visitors(s,side).includes(id))return false
 if(full(c)&&!emptyCage(s,side))return false
 c.target=id
 schedule(s,side)
 return true
}
export function capture(s:Grove,side:number){
 const c=s.cages[side]
 let changed=false
 // Bounded by available cage space, even after years offline.
 while(c.next>0&&c.next<=s.clock&&!full(c)){
  const {e,count}=flight(s,side)
  if(e<0){c.next=0;return true}
  for(let n=0;n<count&&!full(c);n++)c.catches.push(e)
  s.caught[e]=true
  if(c.bait!==undefined)delete c.bait
  else c.cursor=(c.cursor+1)%2520
  c.next=full(c)||nextWing(s,side)<0?0:c.next+flight(s,side).delay
  changed=true
 }
 return changed
}
export function emptyCage(s:Grove,side:number){
 const c=s.cages[side]
 if(!c||!c.catches.length)return false
 const before=c.catches.length
 c.catches=c.catches.filter(e=>{
  if(s.wings[e]>=limit)return true
  s.wings[e]++
  return false
 })
 if(!c.next)schedule(s,side)
 return before!==c.catches.length
}
export function improve(s:Grove,side:number){
 const c=s.cages[side]
 if(!c||c.level>=3||s.materials[0]<3*c.level||s.materials[3]<3*c.level)return false
 s.materials[0]-=3*c.level
 s.materials[3]-=3*c.level
 c.level++
 schedule(s,side)
 return true
}
export function catchList(a:number[]){
 return [...new Set(a)].map(id=>wingNames[id]+' ×'+a.filter(e=>e===id).length).join(' · ')
}

export const baitDelay=(c:Cage)=>32000-6000*(c.level-1)
export function baitTrap(s:Grove,side:number,id:number){
 const c=s.cages[side]
 if(!Number.isInteger(side)||!c||full(c)||c.bait!==undefined)return false
 const r=lures(s,side).find(v=>v.id===id)
 if(!r||s.materials[r.item]<2||!s.wings[r.ingredient])return false
 s.materials[r.item]-=2
 s.wings[r.ingredient]--
 c.bait=id
 c.next=s.clock+baitDelay(c)
 return true
}
