import {describe,it,expect} from 'vitest'
import {initial,step,plant,collect,ship,craft,calendarProgress,seasonTicks,seasonCollection,seasonPrize,stat,upgrade,milestoneAt,encodeSave,decodeSave,type Farm} from '../src/modules/farm'
import {calendarBoundary,settleCalendar,seasonMetrics,seasonTier} from '../src/modules/farm/calendar'
describe('four seasons and repeatable local trials',()=>{
 it('rolls deterministically, fixes difficulty at season start and does not carry older counters',()=>{
  const s=initial()
  s.gathered.wheat=7;s.sold.wheat=3
  expect(calendarProgress(s).rows[0].alternatives[0].current).toBe(7)
  s.money=10000
  while(s.levels.cart<6)expect(upgrade(s,'cart',milestoneAt(s.levels.cart+1)?'a':undefined)).toBe('')
  expect(calendarProgress(s).tier).toBe(0)
  s.tick=seasonTicks-1;step(s)
  expect(calendarProgress(s)).toMatchObject({def:{name:'Лето'},tier:2,remaining:seasonTicks})
  expect(s.calendar.baseline).toEqual(seasonMetrics(s))
  expect(calendarProgress(s).rows[0].alternatives[0].target).toBe(48)
  for(let i=2;i<=4;i++){s.tick=i*seasonTicks-1;step(s)}
  expect(calendarProgress(s)).toMatchObject({year:2,def:{name:'Весна'}})
  expect(s.calendar.receipts).toHaveLength(0)
 })
 it('credits gathered products only on successful pickup and sold products only upon return',()=>{
  const s=initial();s.stock={egg:12}
  expect(collect(s,1)).toContain('Склад');expect(s.gathered.egg).toBeUndefined()
  s.stock={egg:11};expect(collect(s,1)).toBe('');expect(s.gathered.egg).toBe(1)
  expect(collect(s,1)).toBe('');expect(s.gathered.egg).toBe(1)
  s.stock={wheat:4};expect(ship(s,{wheat:4})).toBe('')
  expect(calendarProgress(s).rows[1].alternatives[0].current).toBe(0)
  for(let i=0;i<90;i++)step(s)
  expect(calendarProgress(s).rows[1].alternatives[0].current).toBe(4)
 })
 it('awards only once including after reload, and settles an action on the last tick before rollover',()=>{
  const s=initial();s.gathered.wheat=12;s.sold.wheat=6
  s.tick=seasonTicks-1
  const money=s.money
  step(s)
  expect(s.calendar.receipts).toEqual([{index:0,tier:0,coins:40,tick:seasonTicks-1}])
  expect(s.money).toBe(money+40)
  expect(s.calendar.index).toBe(1)
  const saved=decodeSave(encodeSave(s,{muted:false,wheat:false,paused:false}))
  expect(saved.ok).toBe(true)
  if(!saved.ok)return
  const copy=saved.data.farm
  for(let i=0;i<20;i++)step(copy)
  expect(copy.calendar.receipts).toHaveLength(1);expect(copy.money).toBe(money+40)
 })
 it('all four competitions have attainable rules; winter accepts an ordinary or guild route; album counts collections',()=>{
  const s=initial()
  const base=s.money
  s.gathered.wheat=12;s.sold.wheat=6;settleCalendar(s);settleCalendar(s)
  expect(s.money).toBe(base+40)
  s.tick=seasonTicks-1;step(s);s.gathered.egg=16;s.trips=3;settleCalendar(s)
  s.tick=seasonTicks*2-1;step(s);s.crafted.cake=12;s.sold.cake=6;settleCalendar(s)
  s.tick=seasonTicks*3-1;step(s);s.completed[0]=4;s.revenue=400;settleCalendar(s)
  expect(seasonCollection(s)).toEqual({counts:[1,1,1,1],sets:1,total:4})
  expect(s.calendar.receipts.map(r=>r.coins)).toEqual([40,55,85,110])
  s.tick=seasonTicks*4-1;step(s);expect(calendarProgress(s).receipt).toBeUndefined()
  expect(calendarProgress(s).rows[0].alternatives[0].current).toBe(0)
  expect(seasonPrize(0,2)).toBe(240);expect(seasonTier(3)).toBe(1)
 })
})

import {buy,adopt,refill,slots,bestLoad,used,catchTap,storeCage,goods,recipes,planRecipe,hasFreeStation,orders,canSpend,deliver,upgradeCost} from '../src/modules/farm'
it('earns one full set of four seals on a real farm starting with 60 coins, without test currency or goods',()=>{
 const s=initial()
 for(let t=0;t<4*seasonTicks;t++){
  if(t%10===0){
   if(s.enemy)while(s.enemy)catchTap(s)
   if(s.cage)storeCage(s)
   for(const d of [...s.drops])collect(s,d.id)
   if(!s.water&&!s.refill)refill(s)
   for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<Math.min(7,s.animals.length))plant(s,a.x,a.y,false)
   if(s.wheat.length<6&&used(s)<stat(s,'store')-4)plant(s,47+(t%3)*6,45+(t%4)*4,true)
   if(s.revenue>=100&&s.animals.length<7&&s.money>=(s.animals.length>=3?60:40))buy(s,s.animals.length>=3)
   if(s.revenue>=180&&!s.pets.cat&&s.money>=35)adopt(s,'cat')
   const priority=['cart','store','well','mill','oven','dairy'] as const
   const next=priority.filter(b=>s.levels[b]<2).sort((a,b)=>s.levels[a]-s.levels[b])[0]
   if(s.revenue>=60&&next&&s.money>=upgradeCost(next,s.levels[next]))upgrade(s,next)
   // Spring has an explicit grain selling target; autumn prioritizes real workshop goods.
   if(s.calendar.index!==0)for(const key of ['flour','cheese','pie','bread','cake']){
    const r=recipes[key];if(hasFreeStation(s,r.site)&&planRecipe(s,r).ready)craft(s,key)
   }
   if(!s.trip){
    const board=orders(s.completed,s.levels.cart),i=board.findIndex(o=>slots(o.cost)<=stat(s,'cart')&&canSpend(s,o.cost))
    if(s.calendar.index===3&&i>=0)deliver(s,i)
    else{const b=bestLoad(s);if(slots(b))ship(s,b)}
   }
  }
  step(s);expect(used(s)).toBeLessThanOrEqual(stat(s,'store'))
 }
 console.log('First year',s.calendar.receipts,seasonCollection(s))
 expect(seasonCollection(s).sets).toBe(1)
})
