import {describe,it,expect} from 'vitest'
import {activeMission,adopt,bestLoad,buy,canSpend,catchTap,collect,craft,deliver,initial,journeyReward,missionProgress,missions,orders,plant,refill,ship,sites,slots,stat,step,storeCage,upgrade,upgradeCost,type Farm} from '../src/modules/farm'
import {advanceJourney} from '../src/modules/farm/journey'
const run=(s:Farm,n:number)=>{for(let i=0;i<n;i++)step(s)}

describe('farmer journey',()=>{
 it('pays only on the cart return, exactly once, separate from revenue and campaign survival',()=>{
  const s=initial(true)
  s.stock={pie:1,cheese:1}
  expect(ship(s,s.stock)).toBe('')
  expect(s.sold).toEqual({})
  run(s,89)
  expect(s.milestones).toEqual([])
  expect(s.campaign).toBe(true)
  expect(s.trips).toBe(0)
  run(s,1)
  expect(s.revenue).toBe(188)
  expect(s.money).toBe(60+188+20)
  expect(s.sold).toEqual({pie:1,cheese:1})
  expect(s.trips).toBe(1)
  expect(s.campaign).toBe(false)
  expect(s.milestones).toEqual([{id:'first-trade',coins:20,tick:90}])
  run(s,50)
  expect(s.money).toBe(268)
  expect(activeMission(s)?.id).toBe('expansion')
  expect(buy(s,false)).toBe('')
  expect(upgrade(s,'well')).toBe('')
  expect(upgrade(s,'mill')).toBe('')
  step(s)
  expect(s.milestones.map(r=>r.id)).toEqual(['first-trade','expansion'])
  expect(s.revenue).toBe(188)
  expect(s.money).toBe(268-40-30-25+25)
 })
 it('counts production at completion, not queueing or failed recipes',()=>{
  const s=initial()
  s.stock={egg:4}
  expect(craft(s,'cake')).toBe('')
  expect(craft(s,'cake')).toBe('')
  expect(craft(s,'bread')).not.toBe('')
  expect(s.crafted).toEqual({})
  run(s,69)
  expect(s.crafted).toEqual({})
  run(s,1)
  expect(s.crafted).toEqual({cake:1})
  expect(s.jobs.oven?.output).toBe('cake')
  run(s,70)
  expect(s.crafted).toEqual({cake:2})
  run(s,20)
  expect(s.crafted).toEqual({cake:2})
 })
 it('accepts orders or regular trips, without adding different alternatives together',()=>{
  const s=initial();s.revenue=600;s.sold.twins=2;s.completed=[1,1,1];s.trips=11
  const m=missions.find(m=>m.id==='market')!
  expect(missionProgress(s,m).done).toBe(false)
  s.trips=12
  expect(missionProgress(s,m).done).toBe(true)
  s.trips=4;s.completed=[2,1,1]
  expect(missionProgress(s,m).done).toBe(true)
  s.sold.twins=1
  expect(missionProgress(s,m).done).toBe(false)
 })
 it('credits already-achieved later criteria, is deterministic and resets with the party',()=>{
  const s=initial();s.revenue=1500;s.money=100
  s.levels={well:2,store:2,cart:1,mill:1,oven:1,dairy:1}
  s.crafted={flour:4,cake:4};s.sold={cake:4,flour:4,twins:2,fox:2};s.trips=12
  s.completed=[4,0,0];s.animals.push({...s.animals[0],id:3});s.pets.cat={x:30,y:60,dir:1,frame:45,rest:0,badge:null}
  const copy=structuredClone(s)
  expect(advanceJourney(s).length).toBe(6)
  expect(advanceJourney(copy)).toEqual(s.milestones)
  expect(copy).toEqual(s)
  expect(s.money).toBe(100+240)
  expect(journeyReward(s)).toBe(240)
  expect(activeMission(s)).toBeUndefined()
  expect(advanceJourney(s)).toEqual([])
  expect(s.revenue).toBe(1500)
  expect(initial().milestones).toEqual([])
  expect(initial().money).toBe(60)
 })
 it('can finish the entire journey with only chickens using ordinary gameplay commands',()=>{
  const s=initial()
  const priorities=['well','store','cart','mill','oven','dairy'] as const
  // Deliberately use no cows. A full chicken farm cannot be softlocked by a cheese or pie requirement.
  for(let t=0;t<24000&&activeMission(s);t++){
   if(t%10===0){
    if(s.enemy)while(s.enemy)catchTap(s)
    if(s.cage)storeCage(s)
    for(const d of [...s.drops])collect(s,d.id)
    if(!s.water&&!s.refill)refill(s)
    for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<3)plant(s,a.x,a.y,false)
    if(s.wheat.length<4)plant(s,47+(t%3)*6,45+(t%4)*4,true)
    if(s.revenue>=180){
     if(s.animals.length<3&&s.money>=40)buy(s,false)
     if(!s.pets.cat&&s.money>=35)adopt(s,'cat')
     const b=priorities.find(k=>s.levels[k]===0&&s.money>=upgradeCost(k,0))
     if(b)upgrade(s,b)
     else if(sites.every(k=>s.levels[k]>=1)){
      const b=priorities.slice(0,2).find(k=>s.levels[k]===1&&s.money>=upgradeCost(k,1))
      if(b)upgrade(s,b)
     }
     for(const key of ['flour','cake'])if(!s.jobs[key==='flour'?'mill':'oven'])craft(s,key)
    }
    if(!s.trip){
     const idx=orders(s.completed).findIndex(o=>slots(o.cost)<=stat(s,'cart')&&canSpend(s,o.cost))
     if(idx!==-1)deliver(s,idx)
     else{
      const load=bestLoad(s)
      if(slots(load))ship(s,load)
     }
    }
   }
   step(s)
  }
  expect(s.milestones.map(r=>r.id)).toEqual(missions.map(m=>m.id))
  expect(s.animals.every(a=>!a.cow)).toBe(true)
  expect(journeyReward(s)).toBe(240)
  expect(s.revenue).toBeGreaterThanOrEqual(1500)
  expect(s.tick).toBeLessThan(24000)
  console.log('Journey completed after',Math.round(s.tick/10),'game seconds;',s.revenue,'revenue;',s.milestones.map(x=>Math.round(x.tick/10)))
 })
})
