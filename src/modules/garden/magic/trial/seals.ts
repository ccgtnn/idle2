import {squad} from './squad'
import type {Grove} from '../model'
import {grades,recipes} from '../formula'
import {opponents,thorn,replay,turnLimit,type Sample} from './battle'
export const freshSeals=()=>Array<number>(opponents.length*2).fill(-1)
export const indexOfSeal=(foe:number,grade:number)=>foe*2+Number(grades[grade].power>0)
export function validSeals(s:Grove,level:number){
 return Array.isArray(s.seals)&&s.seals.length===opponents.length*2&&s.seals.every((k,i)=>
  k===-1||Number.isInteger(k)&&k>=0&&k<s.bottles.length&&k%5<=level&&s.brews[Math.floor(k/5)]>0&&
  Number(grades[k%5].power>0)===i%2)
}
// Awards are records of the first successful trial with an actual flask. No payouts.
export function recordSeal(s:Grove,foe:number,sample:Sample,actions:number[]){
 const {id,grade}=sample,slot=id*5+grade
 if(sample.mix!==undefined||!Number.isInteger(foe)||!opponents[foe]||!Number.isInteger(id)||!recipes[id]||
  !Number.isInteger(grade)||!grades[grade]||!s.bottles[slot])return false
 const index=indexOfSeal(foe,grade)
 if(s.seals[index]!==-1||actions.length>turnLimit)return false
 const team=squad(s)
 if(foe===thorn&&!team)return false
 const {b}=replay(foe,sample,actions,team)
 if(b.result!=='won'||b.turn!==actions.length)return false
 s.seals[index]=slot
 return true
}
