import {describe,it,expect} from 'vitest'
import {initial,activeJobs,advance,step,sites,upgrade,upgradeCost,maxLevel,stat,statAt,levelRank,visualTier,milestoneAt,branches,hasBranch,refill,refillTime,travelTime,plant,waterCost,setIrrigation,storageSpace,used,slots,ship,setRoute,setProductionAuto,autoCanSpend,orderBonus,shipmentQuote,deliver,craft,recipes,planRecipe,untilPerk,untilExtra,storeCage,type Farm,type Site,type Branch} from '../src/modules/farm'
import {cartPosition,activity} from '../src/modules/farm/motion'
import {visit} from '../src/modules/farm/traps'
const rich=()=>{const s=initial();s.money=100000;return s}
const run=(s:Farm,n:number)=>{for(let i=0;i<n;i++)advance(s)}
function level(s:Farm,b:Site,n:number,iv:Branch='a',vii:Branch='a'){
 while(s.levels[b]<n-1){
  const stage=milestoneAt(s.levels[b]+1)
  expect(upgrade(s,b,stage==='iv'?iv:stage==='vii'?vii:undefined)).toBe('')
 }
}
describe('ten levels and specialization paths',()=>{
 it('all 24 choices and 60 levels have valid stats, increasing costs and immutable paid upgrades',()=>{
  for(const b of sites)for(const iv of ['a','b'] as const)for(const vii of ['a','b'] as const){
   const s=rich();let previous=stat(s,b),price=0
   for(let i=1;i<=maxLevel;i++){
    const now=upgradeCost(b,i-1)
    expect(now).toBeGreaterThan(price);price=now
    const stage=milestoneAt(i),choice=stage==='iv'?iv:stage==='vii'?vii:undefined
    const before=structuredClone(s)
    if(stage){expect(upgrade(s,b)).not.toBe('');expect(s).toEqual(before)}
    else {expect(upgrade(s,b,'a')).not.toBe('');expect(s).toEqual(before)}
    const predicted=statAt(s,b,i,choice)
    expect(upgrade(s,b,choice)).toBe('')
    expect(s.money).toBe(before.money-now)
    expect(stat(s,b)).toBe(predicted);expect(predicted).toBeGreaterThan(previous)
    previous=predicted
    expect(levelRank(s.levels[b])).not.toBe('—')
    expect(visualTier(i)).toBe(i<3?0:i<6?1:2)
   }
   expect(visualTier(0)).toBe(0);expect(levelRank(maxLevel)).toBe('X')
   expect(hasBranch(s,b,'iv',iv)).toBe(true);expect(hasBranch(s,b,'vii',vii)).toBe(true)
   expect(branches[b].iv[iv].detail).toBeTruthy()
   const max=structuredClone(s)
   expect(upgradeCost(b,maxLevel)).toBe(0)
   expect(upgrade(s,b)).not.toBe('');expect(s).toEqual(max)
  }
 })
 it('insufficient coins at a branch do not set the path or lose money',()=>{
  const s=rich();level(s,'well',3)
  s.money=upgradeCost('well',2)-1
  const before=structuredClone(s)
  expect(upgrade(s,'well','a')).toContain('Не хватает')
  expect(s).toEqual(before)
 })
 it('well choices change real capacity, refill duration and dry water consumption',()=>{
  const pool=rich(),spring=rich();level(pool,'well',4,'a');level(spring,'well',4,'b')
  expect(stat(pool,'well')).toBe(19);expect(stat(spring,'well')).toBe(15)
  expect(refillTime(pool)).toBe(36);expect(refillTime(spring)).toBe(28)
  spring.water=1;refill(spring);expect(spring.refill).toBe(28);expect(activity(spring,'well')).toBe(1)
  run(spring,10);level(spring,'well',5,'b');expect(spring.refill).toBe(18);run(spring,18)
  expect(spring.water).toBe(stat(spring,'well'))
  level(spring,'well',7,'b','b');spring.water=2;spring.waterings=0
  expect(plant(spring,50,50,true)).toBe('');expect(plant(spring,50,50,true)).toBe('')
  expect(waterCost(spring)).toBe(0)
  expect(plant(spring,50,50,true)).toBe('');expect(spring.water).toBe(0)
  expect(plant(spring,50,50,true)).not.toBe('')
  spring.season.active='rain';expect(plant(spring,50,50,true)).toBe('');expect(spring.waterings).toBe(3)
 })
 it('irrigation is opt-in, only plants feed for hungry animals and stops when disabled',()=>{
  const s=rich();level(s,'well',7,'a','a');s.grass=[];s.wheat=[];s.water=8;s.tick=9
  s.animals[0].satiety=0;s.animals[0].food=null
  expect(s.irrigation).toBe(false);step(s)
  expect(s.water).toBe(8);expect(s.grass.length).toBe(0)
  expect(setIrrigation(s,true)).toBe('');s.tick=19
  step(s);expect(s.water).toBe(7);expect(s.wheat.length).toBe(0)
  expect(s.grass.length>0||s.animals.some(a=>a.satiety>0||a.food)).toBe(true)
  setIrrigation(s,false);s.grass=[];s.tick=29;step(s);expect(s.water).toBe(7)
 })
 it('store expansion, cages and reserves use their actual storage and trading rules',()=>{
  const racks=rich(),cages=rich();level(racks,'store',7,'a','b');level(cages,'store',7,'b','a')
  expect(stat(racks,'store')).toBe(88);expect(stat(cages,'store')).toBe(64)
  expect(storageSpace(cages,'fox')).toBe(1);expect(storageSpace(cages,'bear')).toBe(2)
  cages.stock={egg:62};cages.cage={kind:'bear',end:180,x:50,y:50}
  expect(storeCage(cages)).toContain('на складе')
  expect(used(cages)).toBe(64);expect(slots({bear:1})).toBe(3)
  cages.tick=100;cages.enemy={kind:'fox',hp:2,end:100,icon:11}
  expect(visit(cages)).toBe('Склад защитил запасы')
  cages.stock={egg:3,wheat:3}
  level(cages,'cart',3)
  expect(autoCanSpend(cages,{egg:2})).toBe(false)
  expect(setRoute(cages,'repeat',{egg:2})).toBe('');advance(cages);expect(cages.trip).toBe(0)
  cages.stock.egg=4;advance(cages);expect(cages.stock.egg).toBe(2)
  run(cages,100);expect(cages.trip).toBe(0);expect(ship(cages,{egg:2})).toBe('')
  run(cages,100);expect(cages.stock.egg).toBe(0)
  expect(setRoute(cages,'orders')).toBe('');advance(cages);expect(cages.trip).toBe(0)
 })
 it('cart upgrades are real and capture price and time at dispatch, not on return',()=>{
  const cargo=rich(),fast=rich();level(cargo,'cart',7,'a','a');level(fast,'cart',7,'b','b')
  expect(stat(cargo,'cart')).toBe(27);expect(stat(fast,'cart')).toBe(24)
  expect(travelTime(cargo)).toBe(70);expect(travelTime(fast)).toBe(55)
  cargo.stock={egg:3};expect(shipmentQuote(cargo,{egg:3})).toBe(33)
  expect(ship(cargo,{egg:3})).toBe('');expect(cargo.tripTotal).toBe(70)
  expect(cartPosition(cargo.trip,cargo.tripTotal)).toBe(0)
  run(cargo,11);expect(cartPosition(cargo.trip,cargo.tripTotal)).toBe(132)
  level(cargo,'cart',10,'a','a');expect(cargo.trip).toBe(59);expect(cargo.payment).toBe(33)
  run(cargo,58);expect(cargo.revenue).toBe(0);advance(cargo);expect(cargo.revenue).toBe(33);expect(cargo.trips).toBe(1)
  fast.stock={egg:3};expect(orderBonus(fast,5)).toBe(7)
  expect(deliver(fast,0)).toBe('');expect(fast.payment).toBe(37)
  run(fast,55);expect(fast.completed).toEqual([1,0,0]);expect(fast.revenue).toBe(37)
 })
 it('oven choice saves eggs and reserves bonus output, speed and larger automated queue work',()=>{
  const s=rich(),fast=rich();level(s,'oven',7,'b','a');level(s,'store',7,'a','b')
  level(fast,'oven',7,'a','b');level(fast,'store',4,'a')
  expect(stat(fast,'oven')-stat(s,'oven')).toBe(60)
  s.stock={egg:24}
  for(let i=1;i<=12;i++){
   expect(untilPerk(s,'oven')).toBe(3-(i-1)%3)
   expect(untilExtra(s,'oven')).toBe(4-(i-1)%4)
   const plan=planRecipe(s,recipes.cake)
   expect(plan.cost.egg).toBe(i%3===0?1:2);expect(plan.qty).toBe(i%4===0?2:1)
   expect(craft(s,'cake')).toBe('');run(s,40)
  }
  expect(s.crafted.cake).toBe(15);expect(s.stock.egg).toBe(4)
  fast.stock={egg:18};expect(craft(fast,'cake')).toBe('')
  expect(setProductionAuto(fast,'oven',true)).toBe('')
  run(fast,5);expect(activeJobs(fast,'oven').length).toBe(2);expect(fast.waiting.oven?.length).toBe(3)
  expect(setProductionAuto(fast,'oven',false)).toBe('')
  run(fast,150);expect(fast.crafted.cake).toBe(5);expect(fast.stock.egg).toBe(8)
 })
 it('mill and dairy branch bonuses stack predictably, alternate automation requires consent',()=>{
  const m=rich(),d=rich();level(m,'mill',7,'a','a');level(m,'store',7,'a','b')
  level(d,'dairy',7,'a','a');level(d,'store',7,'a','b')
  m.stock={wheat:4}
  for(let i=1;i<=4;i++){
   const plan=planRecipe(m,recipes.flour);expect(plan.cost.wheat).toBe(1);expect(plan.qty).toBe(i===4?2:1)
   expect(craft(m,'flour')).toBe('');run(m,40)
  }
  expect(m.crafted.flour).toBe(5)
  d.stock={milk:20}
  for(let i=1;i<=10;i++){
   expect(planRecipe(d,recipes.cheese).qty).toBe(1+Number(i%2===0)+Number(i%5===0))
   expect(craft(d,'cheese')).toBe('');run(d,40)
  }
  expect(d.crafted.cheese).toBe(17)
  for(const site of ['mill','dairy'] as const){
   const t=rich();const raw=site==='mill'?'wheat':'milk',item=site==='mill'?'flour':'cheese'
   expect(setProductionAuto(t,site,true)).not.toBe('')
   level(t,site,7,'b','b');level(t,'store',4)
   expect(stat(t,site)).toBe(370);t.stock[raw]=10
   expect(setProductionAuto(t,site,true)).not.toBe('')
   expect(craft(t,item)).toBe('')
   expect(setProductionAuto(t,site,true)).toBe('');advance(t)
   expect(activeJobs(t,site).length).toBe(2);advance(t)
   expect(t.waiting[site]?.length).toBe(1)
   setProductionAuto(t,site,false);run(t,100)
   expect(t.crafted[item]).toBeGreaterThanOrEqual(2);expect(t.jobs[site]).toBeUndefined()
  }
 })
})
