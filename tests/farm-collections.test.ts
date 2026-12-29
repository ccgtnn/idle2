import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import * as api from '../src/modules/farm'
import {breedIds,breeds,buyBreed,breedError,breedUnlocked,collectionProgress,type Breed,type Farm} from '../src/modules/farm'
import {animal} from '../src/modules/farm/herd'
import type {AnimalTrait} from '../src/modules/farm/forage'
const prefs={muted:true,wheat:false,paused:false}
function qualified(){
 const s=api.initial()
 s.gathered={egg:20,twins:2,milk:12,nectar:2}
 s.money=2000
 return s
}
describe('rare breeds and collections',()=>{
 it('opens breeds only through permanent collection progress; purchases are atomic, one per breed, and sale cannot duplicate money',()=>{
  const s=api.initial(),before=JSON.stringify(s)
  expect(buyBreed(s,'sapphire')).toMatch(/коллекцию/)
  expect(buyBreed(s,'unknown' as Breed)).not.toBe('')
  expect(JSON.stringify(s)).toBe(before)
  s.gathered={egg:20,twins:2}
  expect(breedUnlocked(s,'sapphire')).toBe(true)
  expect(breedUnlocked(s,'lunar')).toBe(false)
  expect(buyBreed(s,'sapphire')).toMatch(/мон./)
  s.money=500
  expect(buyBreed(s,'sapphire')).toBe('')
  const a=s.animals.at(-1)!
  expect(a).toMatchObject({id:3,cow:false,breed:'sapphire'})
  expect(s.money).toBe(350)
  expect(buyBreed(s,'sapphire')).toMatch(/Уже/)
  expect(api.sellAnimal(s,a.id)).toBe('')
  expect(api.sellAnimal(s,a.id)).not.toBe('')
  expect(s.money).toBe(425)
  expect(s.revenue).toBe(0)
  expect(breedUnlocked(s,'sapphire')).toBe(true)
  expect(buyBreed(s,'sapphire')).toBe('')
  while(s.animals.length<7){s.money+=60;expect(api.buy(s,true)).toBe('')}
  s.gathered.milk=12;s.gathered.nectar=2
  const full=JSON.stringify(s)
  expect(buyBreed(s,'lunar')).toMatch(/мест/)
  expect(JSON.stringify(s)).toBe(full)
 })
 it('produces exactly one special item as final output of each meal, including both specializations',()=>{
  for(const id of breedIds)for(const trait of [undefined,'fast','efficient'] as (AnimalTrait|undefined)[]){
   const s=qualified(),def=breeds[id]
   s.animals=[{...animal(1,def.cow,50,55),breed:id,trait}]
   s.grass=[{x:50,y:55,id:-1}];s.drops=[]
   s.harvest=0
   api.step(s)
   const capacity=api.mealCapacity(s.animals[0])
   expect(s.animals[0].satiety).toBe(capacity)
   for(let t=0;t<capacity;t++)api.step(s)
   expect(s.harvest).toBe(api.mealYield(trait))
   // Earlier drops may have expired, but the final drop must always be the special one.
   expect(s.drops.filter(d=>d.item===def.item)).toHaveLength(1)
   expect(s.drops.at(-1)?.item).toBe(def.item)
   const drop=s.drops.at(-1)!
   expect(api.collect(s,drop.id)).toBe('')
   expect(api.collect(s,drop.id)).toBe('')
   expect(s.gathered[def.item]).toBe(1)
   expect(s.stock[def.item]).toBe(1)
   // The old global every-tenth-harvest bonus is independent of the special item.
   s.harvest=9;s.animals[0].satiety=1
   api.step(s)
   expect(s.drops.slice(-2).map(d=>d.item)).toEqual([def.item,def.cow?'nectar':'twins'])
  }
 })
 it('counts sales only on return and continues to recognize collected items after spending or selling',()=>{
  const s=qualified()
  s.stock={sapphireEgg:1,lunarMilk:1};s.gathered.sapphireEgg=6;s.gathered.lunarMilk=6
  s.sold.sapphireEgg=5;s.sold.lunarMilk=5
  const complete=()=>collectionProgress(s).find(c=>c.id==='curiosities')!.done
  expect(complete()).toBe(false)
  expect(api.ship(s,s.stock)).toBe('')
  expect(complete()).toBe(false)
  for(let i=0;i<s.tripTotal;i++)api.step(s)
  expect(complete()).toBe(true)
  expect(s.sold.sapphireEgg).toBe(6)
  expect(s.sold.lunarMilk).toBe(6)
  expect(s.revenue).toBe(71)
  expect(s.stock.sapphireEgg).toBe(0)
 })
 it('loads v1 and v2, preserves unique breeds and goods in v4, rejects impossible breed and downgraded snapshots',()=>{
  expect(api.decodeSave(readFileSync('tests/fixtures/farm-v0327.json','utf8')).ok).toBe(true)
  const v2=JSON.parse(readFileSync('tests/fixtures/farm-campaign-near-finish.json','utf8')).run.data
  expect(v2.version).toBe(2)
  expect(api.decodeSave(JSON.stringify(v2)).ok).toBe(true)
  const s=qualified();expect(buyBreed(s,'sapphire')).toBe('');expect(buyBreed(s,'lunar')).toBe('')
  s.stock={sapphireEgg:1,lunarMilk:1}
  const raw=api.encodeSave(s,prefs),parsed=JSON.parse(raw)
  expect(parsed.version).toBe(7);expect(api.decodeSave(raw).ok).toBe(true)
  expect(api.decodeSave(JSON.stringify({...parsed,version:3})).ok).toBe(true)
  expect(api.decodeSave(JSON.stringify({...parsed,version:2})).ok).toBe(false)
  parsed.farm.animals[2].breed='lunar';expect(api.decodeSave(JSON.stringify(parsed)).ok).toBe(false)
  parsed.farm.animals[2].breed='sapphire';parsed.farm.gathered.twins=1
  expect(api.decodeSave(JSON.stringify(parsed)).ok).toBe(false)
  parsed.farm.gathered.twins=2;parsed.farm.animals[3].breed='sapphire'
  expect(api.decodeSave(JSON.stringify(parsed)).ok).toBe(false)
  const invalid=api.initial();invalid.stock.sapphireEgg=1
  expect(api.decodeSave(JSON.stringify({...JSON.parse(api.encodeSave(invalid,prefs)),version:2})).ok).toBe(false)
 })
 it('earns both breeds and completes their special product collection from the real initial farm',()=>{
  const s=api.initial()
  let henTick=0,cowTick=0
  for(let i=0;i<18000;i++){
   if(i%10===0){
    if(s.enemy)while(s.enemy)api.catchTap(s)
    if(s.cage)api.storeCage(s)
    for(const d of [...s.drops])api.collect(s,d.id)
    if(!s.water&&!s.refill)api.refill(s)
    // Focus poultry first, then dairy, then both rare breeds.
    if(!henTick&&!breedError(s,'sapphire')){
     expect(buyBreed(s,'sapphire')).toBe('');henTick=s.tick
     for(const a of [...s.animals])if(!a.breed)expect(api.sellAnimal(s,a.id)).toBe('')
    }
    if(henTick&&!s.animals.some(a=>a.cow)&&s.money>=60)expect(api.buy(s,true)).toBe('')
    if(henTick&&!cowTick&&!breedError(s,'lunar')){
     expect(buyBreed(s,'lunar')).toBe('');cowTick=s.tick
     for(const a of [...s.animals])if(a.cow&&!a.breed)expect(api.sellAnimal(s,a.id)).toBe('')
    }
    for(const a of s.animals){
     if(henTick&&!cowTick&&s.animals.some(a=>a.cow)&&!a.cow)continue
     if(!a.satiety&&!a.food&&s.grass.length<s.animals.length)api.plant(s,a.x,a.y,false)
    }
    if(!s.trip){const cargo=api.bestLoad(s);if(api.slots(cargo))api.ship(s,cargo)}
   }
   api.step(s)
   if(collectionProgress(s).find(c=>c.id==='curiosities')!.done)break
  }
  console.log('Rare breeds real play',henTick/10,cowTick/10,s.tick/10,s.gathered,s.sold)
  expect(henTick).toBeGreaterThan(0);expect(cowTick).toBeGreaterThan(henTick)
  expect(collectionProgress(s).find(c=>c.id==='curiosities')!.done).toBe(true)
  expect(api.decodeSave(api.encodeSave(s,prefs)).ok).toBe(true)
 })
})
