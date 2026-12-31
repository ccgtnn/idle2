import type {Leg,Trek} from '../model'
export type {Leg,Trek} from '../model'
import {dose,quantity,useDose} from '../experiments/catalog'
export {dose} from '../experiments/catalog'
import type {Grove,Plant} from '../model'
import {advise} from '../trial/advice'
import {limit} from '../catalog'
import {grades} from '../formula'
import {positions,selected,profile} from '../trial/squad'
import {advance,initial,stats,thorn} from '../trial/battle'

export const branches=[
 {name:'Ледяной ключ',foe:1,material:0,wing:11,hint:'Оса крадёт энергию. Защищайся или призови Тень.'},
 {name:'Споровый лес',foe:2,material:2,wing:13,hint:'Споровик восстанавливает здоровье. Яд сорвёт лечение.'},
 {name:'Горелая роща',foe:3,material:4,wing:14,hint:'Шипокрыл защищается бронёй. Копи энергию для бури.'}
]
export const newJourney=()=>({best:branches.map(()=>0),rare:branches.map(()=>false),run:null as Trek|null})
export const spent=(run:Trek)=>run.legs.find(x=>x.slot>=0)?.slot??-1
export const route=(run:Trek)=>branches.findIndex(x=>x.foe===run.legs[1]?.foe)
export const turns=(run:Trek)=>run.legs.reduce((v,l)=>v+l.actions.length,0)
function snapshot(p:Plant){
 const copy={...p}
 if(p.learned)copy.learned=p.learned.slice()
 if(p.care)copy.care={...p.care,xp:p.care.xp.slice(),used:p.care.used.slice()}
 return copy
}
export function depart(s:Grove){
 const crew=selected(s,positions(s))
 if(!crew||s.journey.run)return false
 s.journey.run={crew:crew.map(snapshot),legs:[{foe:0,rest:-1,slot:-1,actions:[]}]}
 return true
}
export const restNames=['Родник','Грозовой камень']
export const recover=65,charge=40,baseHP=stats(null).hp
export function camp(hp:number,energy:number,rest:number,max:number){
 return {hp:Math.min(max,hp+(rest===0?recover:0)),energy:Math.min(99,energy+(rest===1?charge:0))}
}
// Store decisions only. A health potion preserves the current health fraction, rounded to whole points.
export function progress(run:Trek){
 const team=run.crew.map(profile)
 let hp=baseHP,energy=0
 for(const [i,leg] of run.legs.entries()){
  const {foe,rest,slot,actions}=leg
  const sample=dose(slot),s=stats(sample,team)
  const carry=camp(hp,energy,rest,baseHP)
  let b={...initial(foe,s),hp:Math.max(1,Math.round(carry.hp*s.hp/baseHP)),energy:carry.energy}
  let last
  for(const action of actions){
   last=advance(foe,s,b,action)
   if(!last)return null
   b=last.next
  }
  hp=Math.max(0,Math.round(b.hp*baseHP/s.hp))
  energy=b.energy
  if(i===run.legs.length-1)return {leg,b,last,s,team,sample,hp,energy}
  if(b.result!=='won')return null
 }
 return null
}
export function step(s:Grove,move:number){
 const r=s.journey.run
 if(!r)return false
 const c=progress(r)
 if(!c||!advance(c.leg.foe,c.s,c.b,move))return false
 c.leg.actions.push(move)
 return true
}
export function retry(s:Grove,one=false){
 const actions=s.journey.run?.legs.at(-1)?.actions
 if(!actions?.length)return false
 actions.length=one?actions.length-1:0
 return true
}
export function legalFoe(stage:number,foe:number){
 return stage===0?foe===0:stage===1?branches.some(b=>b.foe===foe):stage===2&&foe===thorn
}
function plan(s:Grove,foe:number,rest:number,slot:number){
 const r=s.journey.run
 if(!r||!legalFoe(r.legs.length,foe)||![0,1].includes(rest)||progress(r)?.b.result!=='won')return null
 if(slot!==-1&&(!Number.isInteger(slot)||!quantity(s,slot)||spent(r)!==-1))return null
 const leg:Leg={foe,rest,slot,actions:[]}
 return {r,leg}
}
// Only search on request. No payment and no writes during scouting.
export function scout(s:Grove,foe:number,rest:number,slot:number){
 const next=plan(s,foe,rest,slot)
 if(!next)return null
 const {r,leg}=next
 const c=progress({crew:r.crew,legs:[...r.legs,leg]})!
 return advise(foe,c.sample,c.b,c.team)??null
}
export function travel(s:Grove,foe:number,rest:number,slot:number){
 const next=plan(s,foe,rest,slot)
 if(!next)return false
 if(slot!==-1&&!useDose(s,slot))return false
 next.r.legs.push(next.leg)
 return true
}
export function loot(s:Grove){
 const j=s.journey,r=j.run
 if(!r||r.legs.length!==3||progress(r)?.b.result!=='won')return null
 const k=route(r),place=branches[k],potion=dose(spent(r))
 const rare=!!potion&&grades[potion.grade].power<0&&!j.rare[k]
 const amount=j.best[k]?0:6
 return {k,place,rare,amount,total:turns(r),record:!j.best[k]||turns(r)<j.best[k]}
}
export function finish(s:Grove){
 const reward=loot(s)
 if(!reward)return false
 const {k,place,rare,amount,total,record}=reward
 if(s.materials[place.material]+amount>limit||rare&&s.wings[place.wing]>=limit)return false
 if(rare){
  s.wings[place.wing]++
  s.caught[place.wing]=true
  s.journey.rare[k]=true
 }
 s.materials[place.material]+=amount
 if(record)s.journey.best[k]=total
 s.journey.run=null
 return true
}
export function changeRest(s:Grove){
 const leg=s.journey.run?.legs.at(-1)
 if(!leg||leg.rest<0)return false
 leg.rest=1-leg.rest
 leg.actions=[]
 return true
}
