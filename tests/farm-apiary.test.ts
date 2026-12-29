import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import * as api from '../src/modules/farm'
import {encodeCampaign,decodeCampaign} from '../src/modules/farm/campaign-save'
import {startScenario,type CampaignState} from '../src/modules/farm/campaign'
import {advanceFrame} from '../src/modules/farm/feedback'
import type {Farm,Site} from '../src/modules/farm'

const prefs={muted:true,wheat:false,paused:false}
const rich=()=>{const s=api.initial();s.money=20000;return s}
const run=(s:Farm,n:number)=>{for(let i=0;i<n;i++)api.step(s)}
function restore(s:Farm){
 const raw=api.encodeSave(s,prefs),copy=api.decodeSave(raw)
 if(!copy.ok)throw Error('Cannot load valid apiary at '+s.tick)
 expect(api.encodeSave(copy.data.farm,prefs)).toBe(raw)
 return copy.data.farm
}
function level(s:Farm,site:Site,target:number){
 while(s.levels[site]<target)expect(api.upgrade(s,site,api.milestoneAt(s.levels[site]+1)?'a':undefined)).toBe('')
}
function build(s:Farm,n=3){for(let i=1;i<=n;i++)expect(api.upgradeApiary(s,i)).toBe('')}
function harvest(s:Farm,item:api.Honey){
 expect(api.startHoney(s,item)).toBe('')
 const j=s.apiary!.job!
 run(s,j.readyAt-s.tick)
 expect(api.collectHoney(s,j.id)).toBe('')
}
describe('Fellaria apiary',()=>{
 it('only charges a valid next tier and preserves the fresh farm and legacy campaign',()=>{
  const s=api.initial(),before=structuredClone(s)
  expect(api.apiaryLevel(s)).toBe(0)
  expect(api.upgradeApiary(s,1)).toContain('мон.')
  expect(api.startHoney(s,'meadowHoney')).toContain('уровня')
  expect(s).toEqual(before)
  s.money=1000
  expect(api.upgradeApiary(s,2)).not.toBe('')
  expect(api.upgradeApiary(s,1)).toBe('')
  expect(s.money).toBe(925)
  expect(api.upgradeApiary(s,1)).not.toBe('')
  expect(s.money).toBe(925)
  expect(api.upgradeApiary(s,2)).toBe('');expect(api.upgradeApiary(s,3)).toBe('')
  expect(s.money).toBe(630)
  expect(api.upgradeApiary(s,4)).not.toBe('')
  expect(api.apiaryCost(s)).toBe(0)
  s.water=2;const dry=structuredClone(s)
  expect(api.startHoney(s,'lindenHoney')).toContain('воды');expect(s).toEqual(dry)
  s.water=5;s.money=17;const poor=structuredClone(s)
  expect(api.startHoney(s,'lindenHoney')).toContain('мон.');expect(s).toEqual(poor)
  const campaign=api.initial(true),snapshot=structuredClone(campaign)
  expect(api.upgradeApiary(campaign,1)).toContain('свободной')
  expect(campaign).toEqual(snapshot)
  expect(restore(s).apiary?.level).toBe(3)
  const separate:CampaignState={records:{market:{tick:100,medal:'gold'}},run:startScenario('dairy',prefs)}
  expect(decodeCampaign(encodeCampaign(separate)).ok).toBe(true)
  separate.run!.data.farm.apiary={level:1,serial:0,job:null}
  expect(decodeCampaign(encodeCampaign(separate)).ok).toBe(false)
 })
 it('fixes the seasonal duration at start, keeps paid jobs on upgrade and only announces ready once',()=>{
  const s=rich()
  expect(api.upgradeApiary(s,1)).toBe('')
  run(s,1790)
  const before=s.money,water=s.water
  expect(api.startHoney(s,'meadowHoney')).toBe('')
  const job={...s.apiary!.job!}
  expect(job.readyAt-job.startedAt).toBe(150)
  expect(s.money).toBe(before-6);expect(s.water).toBe(water-1)
  const snapshot=structuredClone(s)
  expect(api.startHoney(s,'meadowHoney')).not.toBe('')
  expect(api.collectHoney(s,job.id)).toContain('созревает')
  expect(s).toEqual(snapshot)
  expect(api.upgradeApiary(s,2)).toBe('')
  expect(s.apiary?.job).toEqual(job)
  run(s,60);expect(s.calendar.index).toBe(1)
  const copy=restore(s)
  run(copy,job.readyAt-copy.tick-1)
  expect(api.honeyReady(copy)).toBe(false)
  const ready=advanceFrame(copy,[])
  expect(ready.filter(n=>n.text.includes('мёд готов'))).toHaveLength(1)
  expect(advanceFrame(copy,[]).some(n=>n.text.includes('мёд готов'))).toBe(false)
  expect(api.honeyReady(copy)).toBe(true)
  expect(api.honeyDuration('buckwheatHoney',3600)).toBe(210)
  expect(api.honeyDuration('lindenHoney',1800)).toBe(270)
  expect(api.honeyDuration('lindenHoney',5400)).toBe(360)
 })
 it('holds ripe honey indefinitely without taking a storage slot, respects paid queues and guards stale IDs',()=>{
  const s=rich();build(s)
  s.stock={egg:12};expect(api.used(s)).toBe(12)
  expect(api.craft(s,'cake')).toBe('')
  s.stock.egg=11 // 11 eggs + reserved cake; exact full warehouse.
  expect(api.used(s)).toBe(12)
  expect(api.startHoney(s,'buckwheatHoney')).toBe('')
  const job=s.apiary!.job!
  run(s,job.readyAt-s.tick)
  s.stock={egg:12} // predators may have stolen an item; restore the full-capacity case.
  const copy=restore(s)
  const before=structuredClone(copy)
  expect(api.collectHoney(copy,job.id)).toContain('Склад заполнен')
  expect(copy).toEqual(before)
  expect(api.ship(copy,{egg:1})).toBe('')
  expect(api.collectHoney(copy,job.id)).toBe('')
  expect(copy.stock.buckwheatHoney).toBe(1);expect(copy.gathered.buckwheatHoney).toBe(1)
  expect(api.collectHoney(copy,job.id)).not.toBe('')
  expect(copy.stock.buckwheatHoney).toBe(1)
  expect(api.startHoney(copy,'meadowHoney')).toBe('')
  expect(api.collectHoney(copy,job.id)).not.toBe('')
  expect(copy.apiary?.job?.id).toBe(job.id+1)
  expect(restore(copy).apiary).toEqual(copy.apiary)
 })
 it('uses ordinary paid recipe, queue, inventory and shipment contracts for all three varieties',()=>{
  const s=rich();build(s);level(s,'store',3);level(s,'oven',6);level(s,'well',1)
  for(const [kind,dish] of [['meadowHoney','honeyCake'],['buckwheatHoney','honeyBread'],['lindenHoney','honeyTart']] as const){
   s.water=api.stat(s,'well')
   harvest(s,kind)
   const recipe=api.recipes[dish]
   for(const k of api.goods)if(recipe.cost[k]&&k!==kind)s.stock[k]=recipe.cost[k]
   expect(api.planRecipe(s,recipe).ready).toBe(true)
   const crafted=s.crafted[dish]??0
   expect(api.craft(s,dish)).toBe('')
   expect(s.stock[kind]).toBe(0)
   const loaded=restore(s)
   expect(loaded.jobs).toEqual(s.jobs)
   for(let i=0;i<200&&(s.crafted[dish]??0)===crafted;i++)api.step(s)
   expect(s.crafted[dish]).toBeGreaterThan(crafted)
   expect(api.products[dish][1]).toBeGreaterThan(api.value(recipe.cost))
   expect(api.ship(s,{[dish]:1})).toBe('')
   run(s,s.trip)
   expect(s.sold[dish]).toBe(1)
   expect(restore(s).sold[dish]).toBe(1)
  }
  const noApiary=rich();noApiary.stock={egg:1,meadowHoney:1}
  expect(api.craft(noApiary,'honeyCake')).toContain('пасека')
  expect(noApiary.stock).toEqual({egg:1,meadowHoney:1})
 })
 it('accepts v1–v4, rejects missing apiary, impossible tiers, altered dates and wrong schema versions',()=>{
  const old=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8'))
  for(const v of [1,2,3,4])expect(api.decodeSave(JSON.stringify({...old,version:v})).ok).toBe(true)
  const s=rich();build(s,1)
  expect(api.startHoney(s,'meadowHoney')).toBe('')
  const raw=JSON.parse(api.encodeSave(s,prefs))
  expect(raw.version).toBe(7)
  for(const edit of [
   (x:any)=>x.version=4,(x:any)=>x.farm.apiary.level=4,(x:any)=>x.farm.apiary.job.item='lindenHoney',
   (x:any)=>x.farm.apiary.job.readyAt++,(x:any)=>x.farm.apiary.job.startedAt=1,
   (x:any)=>x.farm.apiary.job.id=0,(x:any)=>x.farm.stock.lindenHoney=1,
   (x:any)=>{delete x.farm.apiary;x.farm.stock.meadowHoney=1},
   (x:any)=>{delete x.farm.apiary;x.farm.last.oven='honeyCake'}
  ]){const bad=structuredClone(raw);edit(bad);expect(api.decodeSave(JSON.stringify(bad)).ok).toBe(false)}
  expect(restore(s).apiary).toEqual(s.apiary)
 })
 it('reaches all three honey varieties and a baked product from just the normal 60-coin start',()=>{
  const s=api.initial()
  let first=0,cake=0
  for(let i=0;i<12000;i++){
   if(i%10===0){
    if(s.enemy)while(s.enemy)api.catchTap(s)
    if(s.cage)api.storeCage(s)
    for(const d of [...s.drops])api.collect(s,d.id)
    if(s.water<3&&!s.refill)api.refill(s)
    for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<s.animals.length)api.plant(s,a.x,a.y,false)
    if(api.honeyReady(s)&&!api.collectHoney(s,s.apiary!.job!.id)&&!first)first=s.tick
    if((s.stock.meadowHoney??0)>0&&!(s.crafted.honeyCake??0)&&!s.jobs.oven){
     if(api.planRecipe(s,api.recipes.honeyCake).ready)api.craft(s,'honeyCake')
    }
    if(s.crafted.honeyCake&&!cake)cake=s.tick
    if(!s.trip){
     const load=api.bestLoad(s)
     if(!(s.crafted.honeyCake??0)){delete load.meadowHoney;if((s.stock.egg??0)&&s.stock.meadowHoney)delete load.egg}
     if(api.slots(load))api.ship(s,load)
    }
    const lv=api.apiaryLevel(s)
    // Get one harvest at each tier before investing again.
    if(lv<3&&(lv===0||s.gathered[api.honeyIds[lv-1]])&&s.money>=api.apiaryCost(s)+20)api.upgradeApiary(s,lv+1)
    const target=api.honeyIds[api.apiaryLevel(s)-1]
    if(target&&!api.honeyError(s,target))api.startHoney(s,target)
    if(cake&&api.honeyIds.every(k=>s.gathered[k])&&s.sold.lindenHoney)break
   }
   api.step(s)
  }
  console.log('Apiary real play: first/cake/three varieties and sale',first/10,cake/10,s.tick/10)
  expect(first).toBeGreaterThan(0)
  expect(cake).toBeGreaterThan(0)
  expect(api.apiaryLevel(s)).toBe(3);expect(s.sold.lindenHoney).toBeGreaterThan(0)
  expect(api.honeyIds.every(k=>s.gathered[k])).toBe(true)
  expect(restore(s).apiary).toEqual(s.apiary)
 })
})
