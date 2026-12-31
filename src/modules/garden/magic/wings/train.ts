import type {Grove} from '../model'
import {bank,form} from '../catalog'
import {oldest} from '../lab'
import {schedule} from '../traps'
import {branches} from '../journey/route'
import {artFor} from './catalog'

export function tuition(s:Grove,i:number,id:number){
 const plant=s.beds[i],a=artFor(id)
 if(!plant||!form(plant.id)||!a)return null
 const route=branches[a.trail],advanced=id%2===0
 const amount=advanced?6:4
 const slot=oldest(s,a.recipe),have=s.materials[route.material]
 const learned=plant.learned?.includes(id)??false
 const lock=!s.journey.best[a.trail]?'Пройди тропу «'+route.name+'».':
  advanced&&!s.journey.rare[a.trail]?'Пройди эту тропу с вредным зельем.':
  advanced&&!plant.learned?.includes(id-1)?'Сначала изучи «'+artFor(id-1)!.name+'».':''
 return {slot,amount,have,learned,lock,material:route.material,ready:!learned&&!lock&&slot>=0&&have>=amount}
}
export function equip(s:Grove,i:number,id:number){
 const p=s.beds[i]
 if(!p?.learned||p.skill===id||id!==0&&!p.learned.includes(id))return false
 p.skill=id
 schedule(s,bank(i))
 return true
}
export function learn(s:Grove,i:number,id:number){
 const cost=tuition(s,i,id)
 if(!cost?.ready)return false
 const p=s.beds[i]!
 s.bottles[cost.slot]--
 s.materials[cost.material]-=cost.amount
 p.learned=[...p.learned??[],id]
 return equip(s,i,id)
}
