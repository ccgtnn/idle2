import type {Grove} from '../model'
import {limit} from '../catalog'
import {pairs,dose,quantity,offset,useDose} from '../experiments/catalog'
import {advance,replay,turnLimit,type Battle} from '../trial/battle'
import {studies,type Report} from './catalog'

export function eligible(k:number,id:number){
 const task=studies[k],p=pairs[id]
 if(!task||!p)return false
 if(k===4&&p.b===0)return false
 if(k===5)return p.a===task.item
 return p.a===task.item||p.b===task.item
}
export function matches(k:number,slot:number){
 const task=studies[k],sample=dose(slot)
 if(!task||sample?.mix===undefined||sample.mix%3<task.q)return false
 return (k!==5||sample.grade>=3)&&eligible(k,Math.floor(sample.mix/3))
}
type Row=NonNullable<ReturnType<typeof advance>>
export function measure(k:number,b:Battle,log:Row[]){
 const won=b.result==='won'
 switch(k){
  case 1:{
   const n=log.reduce((x,m)=>x+m.healed,0)
   return {done:won&&n>=35,text:'Восстановлено ОЗ · '+n+'/35'}
  }
  case 2:{
   const n=log.filter(m=>m.action===1&&m.next.result!=='won'&&m.block>0).length
   return {done:won&&n>=2,text:'Заслоны · '+n+'/2'}
  }
  case 3:return {done:won&&!!log.at(-1)?.storm,text:log.at(-1)?.storm?'Буря сработала':'Нужна буря на последнем ходу'}
  case 5:{
   const n=log.filter(m=>m.storm).length
   return {done:won&&n>=2,text:'Бури · '+n+'/2'}
  }
  default:return {done:won&&b.turn<=7,text:'Ходы · '+b.turn+'/7'}
 }
}
function verified(k:number,r:Report){
 if(!r||Object.keys(r).sort().join(' ')!=='actions slot'||!matches(k,r.slot)||
  !Array.isArray(r.actions)||r.actions.length<1||r.actions.length>turnLimit)return false
 const {b,log}=replay(studies[k].foe,dose(r.slot),r.actions)
 return log.length===r.actions.length&&measure(k,b,log).done
}
export function submit(s:Grove,k:number,r:Report){
 if(!Number.isInteger(k)||s.experiments.reports[k]!==null||!verified(k,r)||!quantity(s,r.slot))return false
 const {item,wing}=studies[k]
 if(s.materials[item]>limit-4||s.wings[wing]>=limit||!useDose(s,r.slot))return false
 s.materials[item]+=4
 s.wings[wing]++
 s.caught[wing]=true
 s.experiments.reports[k]={slot:r.slot,actions:r.actions.slice()}
 return true
}
export function validReports(s:Grove){
 const {made,stock,reports}=s.experiments
 if(!Array.isArray(reports)||reports.length!==studies.length)return false
 const paid=new Map<number,number>()
 for(const leg of s.journey.run?.legs??[])if(leg.slot>=offset)paid.set(leg.slot,1)
 return reports.every((r,k)=>{
  if(r===null)return true
  if(!verified(k,r)||!s.caught[studies[k].wing])return false
  const n=(paid.get(r.slot)??0)+1,index=r.slot-offset
  paid.set(r.slot,n)
  return made[index]-stock[index]>=n
 })
}
// Bounded search on demand. Never run it as part of ticking or loading a save.
export function hint(k:number,slot:number,actions:number[]){
 if(!matches(k,slot))return null
 const foe=studies[k].foe
 const {b,s,log}=replay(foe,dose(slot),actions)
 if(log.length!==actions.length||b.result!=='fight')return null
 let best:{move:number,turn:number,hp:number}|null=null
 function visit(b:Battle,first:number){
  if(b.result!=='fight'){
   if(measure(k,b,log).done&&(!best||b.turn<best.turn||b.turn===best.turn&&b.hp>best.hp))
    best={move:first,turn:b.turn,hp:b.hp}
   return
  }
  if(best&&b.turn>=best.turn)return
  for(let a=0;a<3;a++){
   const row=advance(foe,s,b,a)!
   log.push(row)
   visit(row.next,first<0?a:first)
   log.pop()
  }
 }
 visit(b,-1)
 return best as {move:number,turn:number,hp:number}|null
}
