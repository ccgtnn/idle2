import {describe,it,expect} from 'vitest'
import {initial,advance,step,upgrade,upgradeCost,milestoneAt,sites,stat,used,craft,recipes,planRecipe,activeJobs,duration,ship,deliver,slots,goods,products,contractUnlocked,contracts,contractById,contractRemaining,contractReserve,guildProductionPlan,guildRank,reputation,contractAuto,cancelContract,guildBonus,startContract,shipContract,guildPayment,guildCargo,autoCanSpend,setRoute,setProductionAuto,chooseMastery,masteryPrice,masteries,hasMastery,setAutoSow,refillTime,refillThreshold,autoUnlocked,type Farm,type Site,type Branch,type Item,type Basket} from '../src/modules/farm'
const rich=()=>{const s=initial();s.money=100000;return s}
const level=(s:Farm,b:Site,n:number,iv:Branch='b',vii:Branch='b')=>{
 while(s.levels[b]<n-1){
  const stage=milestoneAt(s.levels[b]+1)
  expect(upgrade(s,b,stage==='iv'?iv:stage==='vii'?vii:undefined)).toBe('')
 }
}
const run=(s:Farm,ticks:number)=>{for(let i=0;i<ticks;i++)advance(s)}
const returnCart=(s:Farm)=>run(s,s.trip)
const ordinary=(s:Farm,n:number)=>{for(let i=0;i<n;i++){s.stock={egg:3,wheat:3};expect(deliver(s,0)).toBe('');returnCart(s)}}
describe('guild progression and multi-trip contracts',()=>{
 it('ordinary orders grant exactly one point on return and rank gates combine reputation and cart level',()=>{
  const s=rich()
  expect(guildRank(s).current.name).toBe('Новичок')
  expect(startContract(s,'inn')).not.toBe('')
  s.stock={egg:3};expect(deliver(s,0)).toBe('');expect(reputation(s)).toBe(0)
  run(s,s.trip-1);expect(reputation(s)).toBe(0);advance(s);expect(reputation(s)).toBe(1)
  ordinary(s,4);expect(reputation(s)).toBe(5)
  expect(startContract(s,'inn')).not.toBe('')
  level(s,'cart',4)
  expect(contractUnlocked(s,contracts[0])).toBe(true)
  expect(contractUnlocked(s,contracts[3])).toBe(false)
  expect(contractUnlocked(s,contracts[6])).toBe(false)
  level(s,'cart',9)
  ordinary(s,10);expect(guildRank(s).current.name).toBe('Партнёр гильдии')
  expect(contractUnlocked(s,contracts[3])).toBe(true)
  ordinary(s,15);expect(contractUnlocked(s,contracts[6])).toBe(true)
  ordinary(s,25);expect(guildRank(s).current.name).toBe('Почётный купец');expect(guildRank(s).next).toBeUndefined()
 })
 it('partial shipment is paid normally; final shipment pays snapshot premium only once on actual return',()=>{
  const s=rich();level(s,'cart',4);level(s,'store',5);ordinary(s,5)
  expect(startContract(s,'inn')).toBe('');const a=s.guild.active!,bonus=a.bonus
  expect(startContract(s,'bakery')).not.toBe('')
  s.stock={bread:8,cake:5,egg:6,wheat:1}
  expect(slots(guildCargo(s))).toBe(13)
  const cargo=guildCargo(s),first=guildPayment(s,cargo),money=s.money,revenue=s.revenue
  expect(shipContract(s)).toBe('');expect(s.money).toBe(money)
  const mid=structuredClone(s)
  expect(cancelContract(s)).not.toBe('');expect(shipContract(s)).not.toBe('');expect(s).toEqual(mid)
  expect(contractRemaining(s)).toMatchObject({bread:8,cake:5,egg:6})
  expect(contractReserve(s)).not.toEqual(contractRemaining(s))
  returnCart(s);expect(s.money).toBe(money+first);expect(s.revenue).toBe(revenue+first)
  expect(s.guild.receipts).toEqual([]);expect(reputation(s)).toBe(5)
  level(s,'cart',10,'b','b');expect(chooseMastery(s,'cart','b')).toBe('')
  expect(s.guild.active!.bonus).toBe(bonus)
  const final=guildPayment(s,guildCargo(s));const before=s.money
  expect(shipContract(s)).toBe('');expect(s.payment).toBe(final)
  run(s,s.trip-1);expect(s.guild.receipts).toEqual([]);expect(s.money).toBe(before)
  advance(s);expect(s.guild.active).toBeNull();expect(s.money).toBe(before+final)
  expect(s.guild.receipts).toEqual([{serial:a.serial,id:'inn',bonus,reputation:3}])
  expect(reputation(s)).toBe(8);expect(s.stock.wheat).toBe(1)
  run(s,100);expect(s.money).toBe(before+final);expect(s.guild.receipts).toHaveLength(1)
  expect(startContract(s,'inn')).toBe('');expect(s.guild.active!.serial).toBe(a.serial+1)
  expect(s.guild.active!.bonus).toBeGreaterThan(bonus)
 })
 it('cancellation after a real partial delivery keeps the earned money but no premium or reputation',()=>{
  const s=rich();level(s,'cart',4);ordinary(s,5);startContract(s,'inn')
  s.stock={egg:2};expect(shipContract(s)).toBe('');returnCart(s)
  const money=s.money;expect(cancelContract(s)).toBe('');expect(s.money).toBe(money)
  expect(s.guild.receipts).toHaveLength(0);expect(reputation(s)).toBe(5)
  expect(startContract(s,'inn')).toBe('');expect(contractRemaining(s)).toEqual(contractById('inn')!.cost)
  expect(shipContract(s)).not.toBe('')
 })
 it('auto dispatch reserves direct target goods, does not spend the promise in auto crafting or sales',()=>{
  const s=rich();level(s,'cart',7);level(s,'oven',7);level(s,'store',7);ordinary(s,5)
  s.stock={egg:8,wheat:4};expect(craft(s,'cake')).toBe('');expect(setProductionAuto(s,'oven',true)).toBe('')
  startContract(s,'inn');expect(autoCanSpend(s,{egg:1})).toBe(false)
  expect(autoCanSpend(s,{wheat:2})).toBe(true)
  expect(setRoute(s,'repeat',{egg:1})).toBe('');run(s,70)
  expect(s.stock.egg).toBe(6);expect(s.trip).toBe(0);expect(s.crafted.cake).toBe(1)
  expect(setProductionAuto(s,'oven',false)).toBe('');expect(setRoute(s,'off')).toBe('')
  expect(contractAuto(s,true)).toBe('')
  run(s,20);expect(s.trip).toBe(0) // no tiny automatic shipment
  s.stock={egg:6,bread:8,cake:5};advance(s)
  expect(s.guild.active?.shipping).toBe(true);expect(s.trip).toBeGreaterThan(0)
  expect(slots(s.cargo)).toBe(19);returnCart(s);expect(s.guild.auto).toBe(false);expect(s.guild.receipts).toHaveLength(1)
 })
 it('planner expands intermediates once and counts reserved future outputs and outbound cargo',()=>{
  const s=rich();level(s,'cart',9);ordinary(s,30);level(s,'mill',9,'b','b');level(s,'dairy',9);level(s,'oven',9);level(s,'store',9)
  s.stock={};startContract(s,'banquet')
  const p=guildProductionPlan(s)
  expect(p.batches.feastPie).toBe(8);expect(p.batches.grainMix).toBe(8)
  expect(p.batches.creamCheese).toBe(8)
  expect(p.batches.fineFlour).toBe(24);expect(p.batches.malt).toBe(20)
  expect(p.raw.egg).toBe(36);expect(p.raw.milk).toBe(64)
  expect(p.raw.wheat).toBeGreaterThan(100)
  s.stock={egg:1,grainMix:1,creamCheese:1};expect(craft(s,'feastPie')).toBe('')
  expect(guildProductionPlan(s).batches.feastPie).toBe(7)
  returnCart(s);run(s,100);expect(guildProductionPlan(s).batches.feastPie).toBe(7)
  expect(shipContract(s)).toBe('');expect(guildProductionPlan(s).batches.feastPie).toBe(7)
  returnCart(s);expect(guildProductionPlan(s).batches.feastPie).toBe(7)
 })
 it('all nine contracts have sensible values and ship in legal loads with no merged receipts',()=>{
  for(const c of contracts){
   const s=rich();level(s,'cart',tiersLevel(c.tier));level(s,'store',10);ordinary(s,[5,15,30][c.tier])
   expect(startContract(s,c.id)).toBe('');const initial=s.revenue,b=s.guild.active!.bonus
   s.stock={...c.cost};let ships=0
   while(s.guild.active&&ships<8){expect(shipContract(s)).toBe('');expect(slots(s.cargo)).toBeLessThanOrEqual(stat(s,'cart'));returnCart(s);ships++}
   expect(s.guild.active).toBeNull();expect(ships).toBeGreaterThanOrEqual(2)
   const value=goods.reduce((n,k)=>n+(c.cost[k]??0)*products[k][1],0)
   expect(c.bonus/value).toBeGreaterThan(.1);expect(c.bonus/value).toBeLessThan(.4)
   expect(s.revenue-initial).toBe(value+b)
   expect(s.guild.receipts).toHaveLength(1)
  }
 })
})
function tiersLevel(tier:number){return [4,7,9][tier]}
describe('terminal mastery',()=>{
 it('all twelve choices are optional, paid once, gated on X, and permanent',()=>{
  for(const b of sites)for(const choice of ['a','b'] as const){
   const s=rich();const initial=structuredClone(s)
   expect(chooseMastery(s,b,choice)).not.toBe('');expect(s).toEqual(initial)
   level(s,b,10)
   const price=masteryPrice(b),money=s.money,old=stat(s,b)
   s.money=price-1;const poor=structuredClone(s)
   expect(chooseMastery(s,b,choice)).not.toBe('');expect(s).toEqual(poor)
   s.money=money;expect(chooseMastery(s,b,choice)).toBe('')
   expect(hasMastery(s,b,choice)).toBe(true);expect(s.money).toBe(money-price)
   expect(stat(s,b)).toBe(old+(masteries[b][choice].statBonus??0))
   const owned=structuredClone(s);expect(chooseMastery(s,b,choice==='a'?'b':'a')).not.toBe('');expect(s).toEqual(owned)
  }
 })
 it('well and storage choices actually affect the field, water and capacity without bypassing it',()=>{
  const s=rich();level(s,'well',10,'a','a');const time=refillTime(s),cap=stat(s,'well');chooseMastery(s,'well','a')
  expect(stat(s,'well')).toBe(cap+10);expect(refillTime(s)).toBe(time-4);expect(refillThreshold(s)).toBe(Math.floor(stat(s,'well')/2))
  const t=rich();level(t,'well',10);level(t,'store',10);chooseMastery(t,'well','b');chooseMastery(t,'store','b')
  t.drops=[];t.animals=[];t.grass=[];t.water=12
  expect(setAutoSow(t,true)).toBe('');for(let i=0;i<200;i++)step(t)
  expect(t.stock.wheat).toBeGreaterThan(0);expect(t.wheat.length).toBeLessThanOrEqual(6)
  expect(used(t)).toBeLessThanOrEqual(stat(t,'store'))
  const id=t.id;setAutoSow(t,false);for(let i=0;i<100;i++)step(t)
  expect(t.wheat).toHaveLength(0);expect(t.id).toBeGreaterThanOrEqual(id)
  t.stock={egg:stat(t,'store')};t.drops=[{id:9999,item:'egg',x:50,y:50,expires:t.tick+100}]
  t.tick=Math.ceil(t.tick/20)*20+19;step(t);expect(t.drops.some(d=>d.id===9999)).toBe(true)
 })
 it('workshop capstones apply to accepted new batches, not existing quantities and duration',()=>{
  const o=rich();level(o,'oven',10,'a','b');level(o,'store',4);o.stock={fineFlour:2,egg:2}
  expect(craft(o,'bun')).toBe('');const first=structuredClone(o.jobs.oven)
  chooseMastery(o,'oven','a');expect(o.jobs.oven).toEqual(first)
  expect(planRecipe(o,recipes.bun).qty).toBe(2);expect(craft(o,'bun')).toBe('');run(o,100)
  expect(o.crafted.bun).toBe(3)
  const m=rich();level(m,'mill',10,'a','a');chooseMastery(m,'mill','a');m.stock={wheat:1};m.perkBatches.mill=2
  expect(planRecipe(m,recipes.flour).qty).toBe(2)
  const d=rich();level(d,'dairy',10,'b','b');chooseMastery(d,'dairy','b');d.stock={milk:1}
  expect(planRecipe(d,recipes.cheese).cost.milk).toBe(1);expect(craft(d,'cheese')).toBe('')
  const aged=rich();level(aged,'dairy',10,'b','b');chooseMastery(aged,'dairy','a')
  expect(planRecipe(aged,recipes.agedCheese).qty).toBe(2)
  const fast=rich();level(fast,'mill',10,'a','a');expect(autoUnlocked(fast,'mill')).toBe(false)
  const durationBefore=duration(fast,recipes.flour);chooseMastery(fast,'mill','b')
  expect(autoUnlocked(fast,'mill')).toBe(true);expect(duration(fast,recipes.flour)).toBeLessThan(durationBefore)
  const oven=rich();level(oven,'oven',10,'a','a');level(oven,'store',6);oven.stock={egg:24}
  chooseMastery(oven,'oven','b');craft(oven,'cake');setProductionAuto(oven,'oven',true);run(oven,8)
  expect(activeJobs(oven,'oven')).toHaveLength(3);expect(oven.waiting.oven).toHaveLength(5)
 })
})
