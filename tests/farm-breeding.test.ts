import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import * as api from '../src/modules/farm'
import {animal} from '../src/modules/farm/herd'
import type {Farm,Animal} from '../src/modules/farm'
const prefs={muted:true,wheat:false,paused:false}
const roundtrip=(s:Farm)=>{
 const decoded=api.decodeSave(api.encodeSave(s,prefs))
 expect(decoded.ok).toBe(true)
 if(!decoded.ok)throw Error('Invalid farm')
 return decoded.data.farm
}
const feed=(a:Animal)=>{a.satiety=api.mealCapacity(a);a.hunger=0;a.mood='rest'}
const readyPair=()=>{
 const s=api.initial();s.money=1500
 for(const a of s.animals)feed(a)
 return s
}
function untilReady(s:Farm){while(s.breeding?.job&&s.tick<s.breeding.job.readyAt)api.step(s)}
describe('breeding and pedigree orders',()=>{
 it('requires two fed parents of one species and reserves the last place; the chosen skill is inherited once',()=>{
  const s=readyPair()
  expect(api.trainAnimal(s,1,'fast')).toBe('')
  expect(api.trainAnimal(s,2,'efficient')).toBe('')
  s.animals[1].satiety=0
  const initial=JSON.stringify(s)
  expect(api.startBreeding(s,1,1)).toMatch(/разных/)
  expect(api.startBreeding(s,1,2)).toMatch(/Накорми/)
  expect(JSON.stringify(s)).toBe(initial)
  feed(s.animals[1])
  while(s.animals.length<6)expect(api.buy(s,false)).toBe('')
  const cash=s.money,serial=s.serial
  expect(api.startBreeding(s,1,2)).toBe('')
  const id=s.breeding!.job!.id
  expect(s.money).toBe(cash-54)
  expect(api.reservedHerdSlots(s)).toBe(1)
  expect(api.occupiedHerdSlots(s)).toBe(7)
  expect(api.buy(s,true)).not.toBe('')
  s.gathered={egg:20,twins:2}
  expect(api.buyBreed(s,'sapphire')).toMatch(/заняты/)
  expect(api.sellAnimal(s,1)).toMatch(/разведении/)
  expect(api.trainAnimal(s,1,'fast')).toMatch(/разведении/)
  expect(api.finishBreeding(s,id)).toMatch(/растёт/)
  expect(api.startBreeding(s,1,2)).not.toBe('')
  const before=JSON.stringify(s)
  const resumed=roundtrip(s)
  expect(JSON.stringify(resumed)).toBe(before)
  untilReady(resumed)
  expect(api.finishBreeding(resumed,id)).toBe('')
  const child=resumed.animals.at(-1)!
  expect(child).toMatchObject({id:serial+1,cow:false,trait:'fast',lineage:{parents:[1,2],generation:1,trait:'fast'}})
  expect(child.breed).toBeUndefined()
  expect(resumed.animals.length).toBe(7)
  expect(api.reservedHerdSlots(resumed)).toBe(0)
  expect(api.finishBreeding(resumed,id)).not.toBe('')
  expect(api.sellAnimal(resumed,child.id)).toBe('')
  expect(api.salePrice(child)).toBe(20)
  expect(roundtrip(resumed).animals.length).toBe(6)
 })
 it('no refund or stale completion after cancellation, no breeding in legacy campaign, no mixed species',()=>{
  const s=readyPair()
  expect(api.buy(s,true)).toBe('')
  feed(s.animals.at(-1)!)
  expect(api.startBreeding(s,1,3)).toMatch(/одного вида/)
  const cash=s.money
  expect(api.startBreeding(s,1,2)).toBe('')
  const old=s.breeding!.job!.id
  expect(api.cancelBreeding(s,old)).toBe('')
  expect(s.money).toBe(cash-30)
  expect(api.cancelBreeding(s,old)).not.toBe('')
  expect(api.startBreeding(s,1,2)).toBe('')
  expect(api.cancelBreeding(s,old)).not.toBe('')
  expect(api.finishBreeding(s,old)).not.toBe('')
  expect(s.money).toBe(cash-60)
  untilReady(s)
  expect(api.finishBreeding(s,s.breeding!.job!.id)).toBe('')
  s.campaign=true
  expect(api.startBreeding(s,1,2)).toMatch(/свободной/)
 })
 it('rare lines are offered only through one-time orders and cannot create a duplicate rare animal or trade revenue',()=>{
  const s=readyPair();s.gathered={egg:20,twins:2}
  expect(api.buyBreed(s,'sapphire')).toBe('')
  const rare=s.animals.at(-1)!,beforeRevenue=s.revenue
  feed(rare)
  expect(api.trainAnimal(s,rare.id,'efficient')).toBe('')
  expect(api.startBreeding(s,rare.id,1,'fastHen')).toMatch(/подходить/)
  const cash=s.money
  expect(api.startBreeding(s,rare.id,1,'sapphireLine')).toBe('')
  const id=s.breeding!.job!.id
  expect(api.reservedHerdSlots(s)).toBe(0)
  expect(s.breeding?.job?.breed).toBe('sapphire')
  expect(s.money).toBe(cash-100)
  untilReady(s)
  const after=roundtrip(s)
  const wallet=after.money,herd=after.animals.length
  expect(api.finishBreeding(after,id)).toBe('')
  expect(after.money-wallet).toBe(220)
  expect(after.revenue).toBe(beforeRevenue)
  expect(after.animals.length).toBe(herd)
  expect(after.breeding?.receipts).toEqual([{id,order:'sapphireLine',tick:after.tick,coins:220}])
  expect(api.finishBreeding(after,id)).not.toBe('')
  expect(api.startBreeding(after,rare.id,1,'sapphireLine')).toMatch(/выполнен/)
  expect(after.money-wallet).toBe(220)
  feed(after.animals.find(a=>a.id===rare.id)!);feed(after.animals[0])
  expect(api.startBreeding(after,rare.id,1)).toBe('')
  untilReady(after)
  expect(api.finishBreeding(after,after.breeding!.job!.id)).toBe('')
  expect(after.animals.at(-1)).toMatchObject({trait:'efficient',lineage:{generation:1}})
  expect(after.animals.filter(a=>a.breed==='sapphire')).toHaveLength(1)
  expect(after.animals.at(-1)?.breed).toBeUndefined()
  expect(roundtrip(after).breeding?.receipts.length).toBe(1)
  const duplicate=JSON.parse(api.encodeSave(after,prefs));duplicate.farm.breeding.receipts.push({...duplicate.farm.breeding.receipts[0],id:2,tick:after.tick})
  expect(api.decodeSave(JSON.stringify(duplicate)).ok).toBe(false)
 })
 it('roundtrips higher generations and rejects impossible ancestry, altered terms, order duplicates, and downgraded saves',()=>{
  const s=readyPair()
  expect(api.trainAnimal(s,1,'efficient')).toBe('')
  expect(api.startBreeding(s,1,2)).toBe('')
  const mid=JSON.parse(api.encodeSave(s,prefs))
  expect(mid.version).toBe(7)
  expect(api.decodeSave(JSON.stringify({...mid,version:3})).ok).toBe(false)
  for(const patch of [{fee:0},{readyAt:0},{parents:[1,1]},{trait:'fast'},{generation:99},{breed:'sapphire'},{id:0}]){
   const bad=JSON.parse(JSON.stringify(mid));Object.assign(bad.farm.breeding.job,patch)
   expect(api.decodeSave(JSON.stringify(bad)).ok).toBe(false)
  }
  untilReady(s);expect(api.finishBreeding(s,s.breeding!.job!.id)).toBe('')
  const child=s.animals.at(-1)!
  feed(child);feed(s.animals[1])
  expect(api.startBreeding(s,child.id,2)).toBe('')
  untilReady(s);expect(api.finishBreeding(s,s.breeding!.job!.id)).toBe('')
  expect(s.animals.at(-1)?.lineage).toMatchObject({generation:2,parents:[child.id,2],trait:'efficient'})
  expect(roundtrip(s).animals.at(-1)?.lineage?.generation).toBe(2)
  const bad=JSON.parse(api.encodeSave(s,prefs));bad.farm.animals.at(-1).lineage.parents=[999,2]
  expect(api.decodeSave(JSON.stringify(bad)).ok).toBe(false)
  const legacy=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8'))
  for(const v of [1,2,3])expect(api.decodeSave(JSON.stringify({...legacy,version:v})).ok).toBe(true)
 })
 it('makes progress and completes all four breeding orders from the ordinary 60-coin start',()=>{
  const s=api.initial(),orderIds=api.breedingOrderIds
  let childBorn=false,firstBirth=0
  for(let i=0;i<30000;i++){
   if(i%10===0){
    if(s.enemy)while(s.enemy)api.catchTap(s)
    if(s.cage)api.storeCage(s)
    for(const d of [...s.drops])api.collect(s,d.id)
    if(!s.water&&!s.refill)api.refill(s)
    for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<s.animals.length)api.plant(s,a.x,a.y,false)
    if(!s.trip){const cargo=api.bestLoad(s);if(api.slots(cargo))api.ship(s,cargo)}
    if(s.breeding?.job&&s.tick>=s.breeding.job.readyAt){
     const j=s.breeding.job
     expect(api.finishBreeding(s,j.id)).toBe('')
     if(j.order===null){childBorn=true;firstBirth=s.tick}
    }
    if(!s.breeding?.job){
     const hen=s.animals.find(a=>!a.cow&&!a.breed)!
     if(!hen.trait&&s.money>=80)api.trainAnimal(s,hen.id,'fast')
     if(!childBorn&&hen.trait==='fast'){
      const partner=s.animals.find(a=>!a.cow&&a.id!==hen.id)!
      if(!api.breedingError(s,hen.id,partner.id,null))expect(api.startBreeding(s,hen.id,partner.id)).toBe('')
     }
     if(childBorn){
      if(s.animals.filter(a=>a.cow&&!a.breed).length<2&&s.money>=60)api.buy(s,true)
      const cow=s.animals.find(a=>a.cow&&!a.breed)
      if(cow&&!cow.trait&&s.money>=120)api.trainAnimal(s,cow.id,'efficient')
      for(const breed of api.breedIds)if(!api.breedError(s,breed))api.buyBreed(s,breed)
      for(const id of orderIds){
       if(api.orderDone(s,id))continue
       const a=s.animals.find(a=>api.matchesOrder(a,id)),b=s.animals.find(b=>a&&b.cow===a.cow&&b.id!==a.id&&b.satiety)
       if(a&&b&&!api.breedingError(s,a.id,b.id,id)){expect(api.startBreeding(s,a.id,b.id,id)).toBe('');break}
      }
     }
    }
    if(s.breeding?.receipts.length===4)break
   }
   api.step(s)
  }
  console.log('Breeding real play',firstBirth/10,s.tick/10,s.breeding?.receipts,s.gathered)
  expect(childBorn).toBe(true)
  expect(s.breeding?.receipts.length).toBe(4)
  expect(roundtrip(s).breeding?.receipts.length).toBe(4)
 })
})
