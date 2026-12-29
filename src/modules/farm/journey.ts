import {sites,type Basket,type Item,type Site} from './catalog'

type Receipt={id:string,coins:number,tick:number}
export const journeyState=()=>({milestones:[] as Receipt[]})
// Only actual outcomes count: recipes on completion, cargo on return, orders on delivery.
type Progress=ReturnType<typeof journeyState>&{
 tick:number,money:number,revenue:number,levels:Record<Site,number>,completed:number[],
 crafted:Basket,sold:Basket,trips:number,animals:readonly {cow:boolean}[],pets:Partial<Record<'cat'|'dog',unknown>>
}
const prepared=['flour','cake','bread','cheese','pie','fineFlour','malt','grainMix','butter','agedCheese','creamCheese','bun','maltBread','feastPie'] as const
const rare=['twins','nectar','amber'] as const
const total=(b:Basket,items:readonly Item[])=>items.reduce((n,k)=>n+(b[k]??0),0)
const values={
 revenue:(s:Progress)=>s.revenue,
 animals:(s:Progress)=>s.animals.length,
 tierII:(s:Progress)=>sites.filter(k=>s.levels[k]>=1).length,
 tierIII:(s:Progress)=>sites.filter(k=>s.levels[k]>=2).length,
 crafted:(s:Progress)=>total(s.crafted,prepared),
 variety:(s:Progress)=>prepared.filter(k=>(s.crafted[k]??0)>0).length,
 orders:(s:Progress)=>s.completed.reduce((a,b)=>a+b,0),
 trips:(s:Progress)=>s.trips,
 rare:(s:Progress)=>total(s.sold,rare),
 helpers:(s:Progress)=>Number(!!s.pets.cat)+Number(!!s.pets.dog),
 beasts:(s:Progress)=>total(s.sold,['fox','bear']),
 prepared:(s:Progress)=>total(s.sold,prepared)
}
type Metric=keyof typeof values
type Criterion={metric:Metric,label:string,target:number}
type Mission={id:string,title:string,coins:number,requirements:readonly (readonly Criterion[])[]}
// Every row is required; alternatives in the same row are OR, all counters are cumulative.
const c=(metric:Metric,label:string,target:number):Criterion=>({metric,label,target})
export const missions:readonly Mission[]=[
 {id:'first-trade',title:'Первые поставки',coins:20,requirements:[
  [c('revenue','Выручка, монет',180)]
 ]},
 {id:'expansion',title:'Растущее хозяйство',coins:25,requirements:[
  [c('animals','Животных в стаде',3)],
  [c('tierII','Зданий уровня II или выше',2)]
 ]},
 {id:'workshops',title:'Свои мастерские',coins:35,requirements:[
  [c('crafted','Изделий мастерских готово',6)],
  [c('variety','Разных рецептов выполнено',2)]
 ]},
 {id:'market',title:'Рыночная репутация',coins:40,requirements:[
  [c('revenue','Выручка, монет',600)],
  [c('orders','Заказов доставлено',4),c('trips','Поездок на рынок',12)],
  [c('rare','Редких товаров продано',2)]
 ]},
 {id:'guardians',title:'Верные помощники',coins:50,requirements:[
  [c('helpers','Кошка или собака',1)],
  [c('beasts','Пойманных зверей продано',2)],
  [c('revenue','Выручка, монет',900)]
 ]},
 {id:'master',title:'Мастер фермы',coins:70,requirements:[
  [c('revenue','Выручка, монет',1500)],
  [c('tierII','Зданий уровня II или выше',6)],
  [c('tierIII','Зданий уровня III',2)],
  [c('prepared','Изделий мастерских продано',8)]
 ]}
]
export function missionProgress(s:Progress,mission:Mission){
 const rows=mission.requirements.map(row=>{
  const alternatives=row.map(x=>({...x,current:Math.min(x.target,values[x.metric](s))}))
  const fraction=Math.max(...alternatives.map(x=>x.current/x.target))
  return {alternatives,fraction,done:fraction>=1}
 })
 return {rows,fraction:rows.reduce((n,r)=>n+r.fraction,0)/rows.length,done:rows.every(r=>r.done)}
}
export const activeMission=(s:Progress)=>missions[s.milestones.length]
export const journeyReward=(s:Progress)=>s.milestones.reduce((n,r)=>n+r.coins,0)
// One pass in the simulation tick, independent of the UI and of optional animation events.
// Receipt and local wallet are updated together. Already achieved later criteria carry forward.
export function advanceJourney(s:Progress){
 const awarded:Receipt[]=[]
 for(let mission=activeMission(s);mission&&mission.requirements.every(row=>row.some(c=>values[c.metric](s)>=c.target));mission=activeMission(s)){
  const receipt={id:mission.id,coins:mission.coins,tick:s.tick}
  s.milestones.push(receipt)
  s.money+=receipt.coins
  awarded.push(receipt)
 }
 return awarded
}
