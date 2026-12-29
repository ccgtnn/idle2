import {priority} from './automation'
import {apiaryLevel} from './apiary-state'
import {goods,products,recipes,workshops,type Site,type WorkshopSite,type Recipe} from './catalog'
import {hasMastery} from './mastery'
import {hasBranch} from './progression'
import {batchInterval} from './perks'
import type {FarmEvent} from './events'
import {type Economy as E,type Batch,type Job,type Station} from './economy-state'
import {stat,used,storageSlots,canSpend,spend,respectsContract} from './inventory'

const stationNames:Record<WorkshopSite,readonly Station[]>={oven:['oven','oven2','oven3'],mill:['mill','mill2','mill3'],dairy:['dairy','dairy2','dairy3']}
export const queueLimit=(e:E,site:Site)=>1+e.levels[site]
export function stationLimit(e:E,site:WorkshopSite){return stationLimitAt(e.levels[site])}
export const stationLimitAt=(level:number)=>level>=9?3:level>=5?2:1
export function activeJobs(e:E,site:Site){
 if(site!=='oven'&&site!=='mill'&&site!=='dairy')return [] as Job[]
 return stationNames[site].flatMap(slot=>e.jobs[slot]?[e.jobs[slot]!]:[])
}
export function nextJob(e:E,site:Site){
 if(site!=='oven'&&site!=='mill'&&site!=='dairy')return
 let first:Job|undefined
 for(const slot of stationNames[site]){
  const job=e.jobs[slot]
  if(job&&(!first||job.ticks<first.ticks))first=job
 }
 return first
}
function freeStation(e:E,site:WorkshopSite){
 const slots=stationNames[site],limit=stationLimit(e,site)
 for(let i=0;i<limit;i++)if(!e.jobs[slots[i]])return slots[i]
}
export const hasFreeStation=(e:E,site:WorkshopSite)=>!!freeStation(e,site)
export const recipeUnlocked=(e:E,r:Recipe)=>e.levels[r.site]>=(r.unlock??0)&&apiaryLevel(e)>=(r.apiary??0)
export const canQueue=(e:E,site:WorkshopSite)=>hasFreeStation(e,site)||(e.waiting[site]?.length??0)<queueLimit(e,site)
export function duration(e:E,r:typeof recipes[string]){
 const wind=r.site==='mill'&&e.season.active==='wind'
 return Math.ceil(r.seconds*1000/stat(e,r.site)/(wind?2:1))
}
// Count accepted upgraded batches only. A failed command never advances the counter.
export function untilPerk(e:E,site:'mill'|'dairy'|'oven'){
 const interval=site==='oven'?(hasBranch(e,'oven','iv','b')?3:0):
  hasBranch(e,site,'iv','a')?(site==='mill'?1:2):batchInterval(site,e.levels[site])
 return interval?interval-e.perkBatches[site]%interval:0
}
export function untilExtra(e:E,site:'mill'|'dairy'|'oven'){
 if(!hasBranch(e,site,'vii','a'))return 0
 const interval=site==='dairy'?5:4
 return interval-e.perkBatches[site]%interval
}
export function planRecipe(e:E,r:Recipe){
 const primary=untilPerk(e,r.site)===1,extra=untilExtra(e,r.site)===1
 const cost={...r.cost}
 const ingredient=r.site==='mill'&&primary?'wheat':r.site==='oven'&&primary?'egg':
  r.site==='dairy'&&hasMastery(e,'dairy','b')?'milk':undefined
 const discounted=!!ingredient&&!!cost[ingredient]
 if(discounted)cost[ingredient]!--
 const masteryExtra=r.site==='oven'&&hasMastery(e,'oven','a')&&!!r.unlock
  ||r.site==='mill'&&hasMastery(e,'mill','a')&&(e.perkBatches.mill+1)%3===0
  ||r.site==='dairy'&&hasMastery(e,'dairy','a')&&(r.output==='agedCheese'||r.output==='creamCheese')
 const qty=1+Number(r.site==='dairy'&&primary)+Number(extra)+Number(masteryExtra)
 const bonus=discounted||qty>1
 return {cost,qty,bonus,ready:recipeUnlocked(e,r)&&canSpend(e,cost)&&used(e)-storageSlots(e,cost)+qty<=stat(e,'store')}
}
function start(e:E,slot:Station,batch:Batch){
 const r=recipes[batch.item],ticks=duration(e,r)
 e.jobs[slot]={output:r.output,ticks,duration:ticks,qty:batch.qty}
}
// All waiting batches were already paid and reserved. Keep FIFO across newly opened stations.
export function fillStations(e:E,site:WorkshopSite){
 const queue=e.waiting[site]
 if(!queue?.length)return
 for(let slot=freeStation(e,site);slot&&queue.length;slot=freeStation(e,site))start(e,slot,queue.shift()!)
}
export function craft(e:E,key:string){
 if(!Object.hasOwn(recipes,key))return 'Нет такого рецепта'
 const r=recipes[key]
 if(apiaryLevel(e)<(r.apiary??0))return 'Нужна пасека уровня '+r.apiary
 if(!recipeUnlocked(e,r))return 'Рецепт откроется на уровне '+((r.unlock??0)+1)
 const p=planRecipe(e,r),slot=freeStation(e,r.site)
 if(!slot&&(e.waiting[r.site]?.length??0)>=queueLimit(e,r.site))return 'Очередь заполнена'
 if(!canSpend(e,p.cost))return 'Нужно ещё · '+goods
  .filter(k=>(p.cost[k]??0)>(e.stock[k]??0))
  .map(k=>products[k][0]+' × '+(p.cost[k]!-(e.stock[k]??0))).join(', ')
 if(!p.ready)return 'Склад заполнен'
 acceptBatch(e,r,p,slot)
 return ''
}
// Shared commit path; the caller has validated the exact accepted plan.
function acceptBatch(e:E,r:Recipe,p:ReturnType<typeof planRecipe>,slot:Station|undefined){
 spend(e,p.cost)
 e.last[r.site]=r.output
 if(e.levels[r.site]>0)e.perkBatches[r.site]++
 const batch={item:r.output,qty:p.qty}
 if(slot)start(e,slot,batch)
 else (e.waiting[r.site]??=[]).push(batch)
}
export function autoUnlocked(e:E,site:'oven'|'mill'|'dairy'){
 return site==='oven'?e.levels.oven>=1:hasBranch(e,site,'vii','b')||site==='mill'&&hasMastery(e,'mill','b')
}
export function setProductionAuto(e:E,site:'oven'|'mill'|'dairy',on:boolean){
 if(on&&(!autoUnlocked(e,site)||!e.last[site]))return 'Сначала открой автоповтор и запусти рецепт'
 e[site==='oven'?'ovenAuto':site==='mill'?'millAuto':'dairyAuto']=on
 return ''
}
export const setOvenAuto=(e:E,on:boolean)=>setProductionAuto(e,'oven',on)
export const productionAuto=(e:E,site:'oven'|'mill'|'dairy')=>e[site==='oven'?'ovenAuto':site==='mill'?'millAuto':'dairyAuto']

// Only the accepted recipe is repeated. New jobs never lose a tick on creation.
export function repeatPlan(e:E,site:WorkshopSite){
 const last=e.last[site]
 if(!autoUnlocked(e,site))return 'Не открыт автоповтор'
 if(!last)return 'Выбери рецепт'
 const limit=site==='oven'?(hasMastery(e,'oven','b')?5:hasBranch(e,'oven','vii','b')?3:e.levels.oven>=2?1:0):1
 const slot=freeStation(e,site)
 if(!slot&&(e.waiting[site]?.length??0)>=Math.min(limit,queueLimit(e,site)))return 'Все места заняты'
 const recipe=recipes[last],plan=planRecipe(e,recipe)
 if(!plan.ready)return canSpend(e,plan.cost)?'Склад заполнен':'Нужно сырьё'
 if(!respectsContract(e,plan.cost))return 'Сырьё в резерве'
 return {recipe,plan,slot}
}
export function autoProduction(e:E){
 for(const site of priority(e)){
  if(!productionAuto(e,site))continue
  const next=repeatPlan(e,site)
  if(typeof next!=='string')acceptBatch(e,next.recipe,next.plan,next.slot)
 }
}
export function advanceProduction(e:E,events?:FarmEvent[]){
 // Tick only jobs present at the start of this tick; new jobs never lose a tick on creation.
 for(const slot of Object.keys(e.jobs) as Station[]){
  const job=e.jobs[slot]!
  if(!--job.ticks){
   e.stock[job.output]=(e.stock[job.output]??0)+job.qty
   e.crafted[job.output]=(e.crafted[job.output]??0)+job.qty
   delete e.jobs[slot]
   const site=recipes[job.output].site
   events?.push({kind:'crafted',site,item:job.output,qty:job.qty,lane:stationNames[site].indexOf(slot)})
  }
 }
 for(const site of workshops)fillStations(e,site)
}
