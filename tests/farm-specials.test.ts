import {it,expect,describe} from 'vitest'
import * as api from '../src/modules/farm'
import {decodeCampaign,encodeCampaign} from '../src/modules/farm/campaign-save'
import {startScenario} from '../src/modules/farm/campaign'
import type {Farm} from '../src/modules/farm'
const prefs={muted:true,wheat:false,paused:false}
function restored(s:Farm){
 const result=api.decodeSave(api.encodeSave(s,prefs))
 if(!result.ok)throw Error('valid snapshot rejected at tick '+s.tick)
 return result.data.farm
}
function run(s:Farm,n:number){for(let i=0;i<n;i++)api.advance(s)}
function goodsFarm(){
 const s=api.initial()
 s.money=20000
 for(let i=1;i<=3;i++)expect(api.upgradeApiary(s,i)).toBe('')
 return s
}
describe('Special deliveries',()=>{
 it('each of nine offers fits cart I, pays the first premium once, then accepts a new trip',()=>{
  let s=goodsFarm()
  expect(api.specialIds).toHaveLength(9)
  for(const id of api.specialIds){
   const o=api.specialOffer(id)
   expect(api.slots(o.cost)).toBeLessThanOrEqual(api.stat(s,'cart'))
   // No season-dependent egg pricing or overlap with automatic guild shipments.
   expect(o.cost.egg).toBeUndefined()
   expect(api.contracts.some(c=>api.goods.some(k=>c.cost[k]&&o.cost[k]))).toBe(false)
   for(const ordinal of [1,2]){
    s.stock={...o.cost}
    const payment=api.value(o.cost)+o.bonus*(ordinal===1?2:1)
    const start=s.money
    expect(api.specialQuote(s,id).total).toBe(payment)
    expect(api.sendSpecial(s,id,ordinal)).toBe('')
    expect(api.sendSpecial(s,id,ordinal)).not.toBe('')
    expect(api.deliver(s,0)).not.toBe('')
    expect(s.payment).toBe(payment)
    run(s,s.trip-1);s=restored(s)
    expect(s.money).toBe(start);expect(s.special?.shipping?.id).toBe(id)
    run(s,1);s=restored(s)
    expect(s.money).toBe(start+payment)
    expect(s.special?.done[id]).toBe(ordinal)
    s.stock={...o.cost}
    const snapshot=structuredClone(s)
    expect(api.sendSpecial(s,id,ordinal)).not.toBe('')
    expect(s).toEqual(snapshot)
   }
  }
  expect(s.trips).toBe(18);expect(api.reputation(s)).toBe(0)
  expect(s.completed).toEqual([0,0,0])
 })
 it('preserves the quote across a cart upgrade, including both VII choices and reload',()=>{
  for(const choice of ['a','b'] as const){
   let s=goodsFarm()
   while(s.levels.cart<5)api.upgrade(s,'cart',s.levels.cart===2?'a':undefined)
   s.stock={twins:2}
   expect(api.sendSpecial(s,'nest',1)).toBe('')
   expect(s.payment).toBe(36)
   expect(api.upgrade(s,'cart',choice)).toBe('')
   s=restored(s);run(s,s.trip)
   expect(s.revenue).toBe(36)
   expect(api.sendSpecial(s,'nest',2)).toBe('')
   expect(restored(s).payment).toBe(choice==='a'?30:32)
  }
 })
 it('reserves only the requested quantity for automatic actions and quick loading',()=>{
  let s=goodsFarm()
  api.upgrade(s,'cart');api.upgrade(s,'oven')
  s.stock={meadowHoney:1,egg:4}
  expect(api.setRoute(s,'repeat',{meadowHoney:1})).toBe('')
  s.last.oven='honeyCake';api.setOvenAuto(s,true)
  expect(api.pinSpecial(s,'meadow')).toBe('')
  s=restored(s)
  expect(api.bestLoad(s)).toEqual({egg:4})
  run(s,20);expect(s.trip).toBe(0);expect(s.jobs.oven).toBeUndefined()
  s.stock.honeyCake=1
  expect(api.sendSpecial(s,'tea',1)).toContain('резерв')
  s.stock.meadowHoney=2
  run(s,1);expect(s.jobs.oven?.output).toBe('honeyCake')
  expect(s.stock.meadowHoney).toBe(1);expect(s.trip).toBe(0)
  expect(api.pinSpecial(s,'tea')).toBe('')
  expect(api.pinSpecial(s,null)).toBe('')
  run(s,1);expect(s.trip).toBeGreaterThan(0)
  expect(s.cargo).toEqual({meadowHoney:1})
 })
 it('keeps pins separate from a running trip and does not consume absent stock',()=>{
  const s=api.initial()
  expect(api.sendSpecial(s,'nest',1)).toContain('товаров')
  expect(s.special).toBeUndefined()
  expect(api.pinSpecial(s,'moon')).toBe('')
  s.stock={twins:1}
  expect(api.sendSpecial(s,'nest',1)).toBe('')
  expect(api.pinSpecial(s,'nest')).toContain('пути')
  expect(restored(s).special?.pinned).toBe('moon')
  run(s,s.trip)
  expect(s.special?.pinned).toBe('moon')
  expect(api.pinSpecial(s,null)).toBe('')
  expect(api.pinSpecial(api.initial(true),'moon')).not.toBe('')
 })
 it('accepts v5 progress and rejects altered manifests, payment, counters, pins and campaign data',()=>{
  const s=goodsFarm()
  s.stock={meadowHoney:1}
  const old=JSON.parse(api.encodeSave(s,prefs));old.version=5
  expect(api.decodeSave(JSON.stringify(old)).ok).toBe(true)
  expect(api.sendSpecial(s,'meadow',1)).toBe('')
  const raw=JSON.parse(api.encodeSave(s,prefs))
  for(const edit of [
   (x:any)=>x.version=5,(x:any)=>x.farm.payment++,(x:any)=>x.farm.cargo={twins:1},
   (x:any)=>x.farm.special.shipping.id='flight',(x:any)=>x.farm.special.pinned='meadow',
   (x:any)=>x.farm.special.done.meadow=1,(x:any)=>x.farm.special.pinned='bad',
   (x:any)=>x.farm.special.shipping.cartLevel=2,(x:any)=>x.farm.delivery=0
  ]){
   const copy=structuredClone(raw);edit(copy)
   expect(api.decodeSave(JSON.stringify(copy)).ok).toBe(false)
  }
  const run=startScenario('dairy',prefs)
  const state={records:{market:{tick:50,medal:'gold' as const}},run}
  expect(decodeCampaign(encodeCampaign(state)).ok).toBe(true)
  api.pinSpecial(run.data.farm,'meadow')
  expect(decodeCampaign(encodeCampaign(state)).ok).toBe(false)
 })
 it('completes an actual honey and pastry delivery starting with 60 coins',()=>{
  let s=api.initial()
  api.pinSpecial(s,'tea')
  for(let i=0;i<3600&&!s.special?.done.tea;i++){
   if(i%10===0){
    if(s.enemy)while(s.enemy)api.catchTap(s)
    if(s.cage)api.storeCage(s)
    for(const d of [...s.drops])api.collect(s,d.id)
    if(s.water<2&&!s.refill)api.refill(s)
    for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<s.animals.length)api.plant(s,a.x,a.y,false)
    if(!s.apiary&&s.money>=87)api.upgradeApiary(s,1)
    if(api.honeyReady(s))api.collectHoney(s,s.apiary!.job!.id)
    if(s.apiary&&!s.apiary.job&&(s.gathered.meadowHoney??0)<2)api.startHoney(s,'meadowHoney')
    if(!s.crafted.honeyCake&&!s.jobs.oven&&s.stock.meadowHoney&&s.stock.egg)api.craft(s,'honeyCake')
    if(!s.trip){
     if(!api.specialError(s,'tea')){expect(api.sendSpecial(s,'tea',1)).toBe('');s=restored(s)}
     else{
      const b=api.bestLoad(s)
      if(s.apiary&&!s.crafted.honeyCake)delete b.egg
      if(api.slots(b))api.ship(s,b)
     }
    }
   }
   api.step(s)
  }
  expect(restored(s).special?.done.tea).toBe(1)
  expect(s.sold.honeyCake).toBe(1);expect(s.sold.meadowHoney).toBe(1)
  console.log('Tea delivered at',s.tick/10,'s')
 })
})
