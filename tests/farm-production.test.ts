import {describe,it,expect} from 'vitest'
import {initial,advance,upgrade,milestoneAt,craft,recipes,products,goods,value,recipeUnlocked,stationLimit,activeJobs,queueLimit,canQueue,planRecipe,duration,used,stat,orders,deliver,ship,shipmentQuote,setRoute,autoCanSpend,type Farm,type Site,type Branch,type Item} from '../src/modules/farm'
import {project} from '../src/modules/farm/motion'
import type {FarmEvent} from '../src/modules/farm/events'
const rich=()=>{const s=initial();s.money=99999;return s}
function level(s:Farm,b:Site,n:number,iv:Branch='a',vii:Branch='b'){
 while(s.levels[b]<n-1){
  const stage=milestoneAt(s.levels[b]+1)
  expect(upgrade(s,b,stage==='iv'?iv:stage==='vii'?vii:undefined)).toBe('')
 }
}
const run=(s:Farm,n:number,events?:FarmEvent[])=>{for(let i=0;i<n;i++)advance(s,events)}
const finish=(s:Farm,key:Item)=>{
 const before=s.crafted[key]??0
 expect(craft(s,key)).toBe('')
 for(let i=0;i<250&&(s.crafted[key]??0)===before;i++)advance(s)
 expect(s.crafted[key]).toBeGreaterThan(before)
}
describe('new goods and parallel workshops',()=>{
 it('nine distinct new products unlock at the required levels and locked recipes never spend',()=>{
  const advanced=Object.values(recipes).filter(r=>r.unlock&&!r.apiary)
  expect(advanced).toHaveLength(9)
  expect(new Set(advanced.map(r=>products[r.output][2])).size).toBe(9)
  for(const r of advanced){
   const s=rich();level(s,r.site,r.unlock!);s.stock={...r.cost}
   const before=structuredClone(s)
   expect(recipeUnlocked(s,r)).toBe(false);expect(planRecipe(s,r).ready).toBe(false)
   expect(craft(s,r.output)).toContain('откроется');expect(s).toEqual(before)
   level(s,r.site,r.unlock!+1)
   expect(recipeUnlocked(s,r)).toBe(true);expect(craft(s,r.output)).toBe('')
   run(s,200);expect(s.stock[r.output]).toBeGreaterThan(0)
   expect(products[r.output][1]).toBeGreaterThan(value(r.cost))
   expect(goods.includes(r.output)).toBe(true)
  }
 })
 it('opens a second station at VI and fills paid queued batches in order without retiming active work',()=>{
  const s=rich();level(s,'oven',5,'a');level(s,'store',5)
  s.stock={egg:5,flour:2,cheese:1}
  expect(stationLimit(s,'oven')).toBe(1)
  expect(craft(s,'cake')).toBe('');expect(craft(s,'bread')).toBe('');expect(craft(s,'pie')).toBe('')
  expect(s.waiting.oven?.map(b=>b.item)).toEqual(['bread','pie'])
  const stock=structuredClone(s.stock),reserved=used(s)
  run(s,5);const first=structuredClone(s.jobs.oven)
  level(s,'oven',6,'a')
  expect(stationLimit(s,'oven')).toBe(2)
  expect(s.jobs.oven).toEqual(first)
  expect(s.jobs.oven2?.output).toBe('bread')
  expect(s.jobs.oven2?.duration).toBe(duration(s,recipes.bread))
  expect(s.waiting.oven?.map(b=>b.item)).toEqual(['pie'])
  expect(s.stock).toEqual(stock);expect(used(s)).toBe(reserved)
  run(s,first!.ticks)
  expect(s.crafted.cake).toBe(1);expect(s.jobs.oven?.output).toBe('pie')
  expect(s.jobs.oven?.ticks).toBe(s.jobs.oven?.duration)
  expect(used(s)).toBe(reserved)
  run(s,200);expect(s.crafted).toEqual({cake:1,bread:1,pie:1});expect(activeJobs(s,'oven')).toEqual([])
 })
 it('three simultaneous completions yield exactly three paid batches and queue starts next tick at full duration',()=>{
  const s=rich();level(s,'oven',10,'a','b');level(s,'store',4)
  s.stock={egg:8}
  expect(stationLimit(s,'oven')).toBe(3)
  for(let i=0;i<4;i++)expect(craft(s,'cake')).toBe('')
  expect(activeJobs(s,'oven')).toHaveLength(3);expect(s.waiting.oven?.length).toBe(1)
  expect(s.stock.egg).toBe(0);expect(used(s)).toBe(4)
  const events:FarmEvent[]=[],ticks=s.jobs.oven!.duration
  run(s,ticks-1,events);expect(events).toEqual([])
  advance(s,events);expect(s.stock.cake).toBe(3);expect(s.crafted.cake).toBe(3)
  expect(events).toHaveLength(3);expect(new Set(events.map(e=>project(e).x)).size).toBe(3)
  expect(activeJobs(s,'oven')).toHaveLength(1)
  expect(s.jobs.oven?.ticks).toBe(ticks);expect(used(s)).toBe(4)
  run(s,ticks,events);expect(s.crafted.cake).toBe(4);expect(used(s)).toBe(4)
  expect(events).toHaveLength(4);expect(activeJobs(s,'oven')).toEqual([])
 })
 it('a queue can fill all stations, but neither queue nor bonus output can overbook storage',()=>{
  const s=rich();level(s,'mill',7,'a','a')
  s.stock={wheat:1,egg:11};s.perkBatches.mill=3
  const before=structuredClone(s)
  expect(planRecipe(s,recipes.flour)).toMatchObject({qty:2,ready:false})
  expect(craft(s,'flour')).toContain('Склад');expect(s).toEqual(before)
  s.stock.egg=10
  expect(craft(s,'flour')).toBe('');expect(used(s)).toBe(12)
  run(s,100);expect(s.stock.flour).toBe(2);expect(used(s)).toBe(12)
  const t=rich();level(t,'oven',10,'a','b');level(t,'store',10,'a','b');t.stock={egg:40}
  const limit=stationLimit(t,'oven')+queueLimit(t,'oven')
  for(let i=0;i<limit;i++)expect(craft(t,'cake')).toBe('')
  expect(canQueue(t,'oven')).toBe(false)
  const full=structuredClone(t)
  expect(craft(t,'cake')).toContain('Очередь');expect(t).toEqual(full)
  run(t,500);expect(t.crafted.cake).toBe(limit);expect(t.stock.egg).toBe(40-2*limit)
 })
 it('specializations apply to real new ingredients and output without conjuring other ingredients',()=>{
  const m=rich();level(m,'mill',7,'a','a')
  m.stock={wheat:1,flour:1};m.perkBatches.mill=3
  expect(planRecipe(m,recipes.fineFlour)).toEqual({cost:{wheat:0,flour:1},qty:2,bonus:true,ready:true})
  expect(craft(m,'fineFlour')).toBe('');run(m,100)
  expect(m.stock.wheat).toBe(1);expect(m.stock.flour).toBe(0);expect(m.stock.fineFlour).toBe(2)
  const d=rich();level(d,'dairy',7,'a','a');d.stock={milk:3};d.perkBatches.dairy=9
  expect(planRecipe(d,recipes.butter).qty).toBe(3)
  finish(d,'butter');expect(d.stock.butter).toBe(3)
  const o=rich();level(o,'oven',7,'b','a');o.stock={fineFlour:1};o.perkBatches.oven=2
  expect(planRecipe(o,recipes.bun)).toMatchObject({cost:{fineFlour:1,egg:0},ready:true})
  finish(o,'bun');expect(o.stock.bun).toBe(1)
 })
 it('the IX premium chain can be made from harvested raw materials and sold with ordinary commands',()=>{
  const s=rich()
  for(const b of ['mill','dairy','oven','store','cart'] as const)level(s,b,9,'b','b')
  s.stock={wheat:10,milk:12,egg:5}
  for(const key of ['flour','flour','fineFlour','malt','grainMix','butter','cheese','agedCheese','creamCheese','feastPie'] as const){
   finish(s,key)
   expect(used(s)).toBeLessThanOrEqual(stat(s,'store'))
  }
  expect(s.stock.feastPie).toBeGreaterThan(0);expect(s.crafted.feastPie).toBeGreaterThan(0)
  const price=shipmentQuote(s,{feastPie:1})
  expect(ship(s,{feastPie:1})).toBe('');run(s,s.tripTotal)
  expect(s.revenue).toBe(price);expect(s.sold.feastPie).toBe(1)
 })
 it('new contracts unlock stably at IV/VII/IX and credit the correct completed row once',()=>{
  const s=rich();s.stock={fineFlour:2,malt:2,grainMix:2}
  expect(orders(s.completed,s.levels.cart)).toHaveLength(3)
  expect(deliver(s,3)).not.toBe('')
  level(s,'cart',4,'a')
  expect(orders(s.completed,s.levels.cart)).toHaveLength(4)
  expect(deliver(s,3)).toBe('');const price=s.payment
  const total=s.trip
  level(s,'cart',9,'a','b')
  expect(orders(s.completed,s.levels.cart)).toHaveLength(6)
  expect(s.trip).toBe(total);expect(s.payment).toBe(price)
  run(s,total);expect(s.completed).toEqual([0,0,0,1]);expect(s.revenue).toBe(price)
  expect(orders(s.completed,s.levels.cart)[3].name).toBe('Утренние плетёнки')
  expect(deliver(s,5)).toBe('');run(s,s.trip)
  expect(s.completed).toEqual([0,0,0,1,0,1])
  const p=rich();level(p,'cart',9,'a','b');p.stock={grainMix:2,malt:2,fineFlour:2}
  expect(setRoute(p,'orders')).toBe('');advance(p);expect(p.delivery).toBe(5)
  level(p,'store',7,'a','a');expect(autoCanSpend(p,{malt:2})).toBe(false)
 })
})
