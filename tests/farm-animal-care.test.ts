import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {initial,buy,trainAnimal,sellAnimal,trainingPrice,salePrice,interval,mealCapacity,decodeSave,encodeSave,saveVersion,type AnimalTrait} from '../src/modules/farm'
import {animal,graze} from '../src/modules/farm/herd'
const prefs={muted:true,wheat:false,paused:false}
describe('individual herd management',()=>{
 it('keeps ordinary animals unchanged and applies true feeding intervals and yields',()=>{
  for(const cow of [false,true])for(const trait of [undefined,'fast','efficient'] as const){
   const a=animal(1,cow,50,55)
   if(trait)a.trait=trait
   const grass=[{x:50,y:55}],drops:number[]=[]
   graze([a],grass,1,undefined,()=>.5,()=>drops.push(1))
   expect(grass).toHaveLength(0)
   expect(a.satiety).toBe(mealCapacity(a))
   const capacity=mealCapacity(a)
   for(let t=2;t<=capacity+1;t++)graze([a],grass,t,undefined,()=>.5,()=>drops.push(t))
   const period=trait==='fast'?(cow?80:50):(cow?100:60)
   expect(drops).toEqual(Array.from({length:trait==='efficient'?3:2},(_,i)=>1+(i+1)*period))
   expect(a.satiety).toBe(0)
  }
 })
 it('training preserves all outstanding output even between production ticks, and cannot be bought twice',()=>{
  for(const cow of [false,true])for(const trait of ['fast','efficient'] as const)for(let left=0;left<=(cow?200:120);left++){
   const s={money:1000,animals:[animal(1,cow,50,55)]},a=s.animals[0]
   a.satiety=left
   const outstanding=Math.ceil(left/interval(a)),price=trainingPrice(a)
   expect(trainAnimal(s,1,trait)).toBe('')
   const trained=s.animals[0]
   expect(Math.ceil(trained.satiety/interval(trained))).toBe(outstanding)
   expect(s.money).toBe(1000-price)
   expect(trainAnimal(s,1,trait)).not.toBe('')
   expect(s.money).toBe(1000-price)
  }
 })
 it('rejects invalid or unaffordable changes atomically and preserves one animal',()=>{
  const s=initial(),before=JSON.stringify(s)
  expect(trainAnimal(s,1,'fast')).toMatch(/Не хватает/)
  expect(trainAnimal(s,999,'fast')).not.toBe('')
  expect(trainAnimal(s,1,'wrong' as AnimalTrait)).not.toBe('')
  expect(sellAnimal(s,999)).not.toBe('')
  expect(JSON.stringify(s)).toBe(before)
  expect(sellAnimal(s,1)).toBe('')
  expect(s.money).toBe(80)
  expect(s.revenue).toBe(0)
  expect(s.sold).toEqual({})
  expect(s.trips).toBe(0)
  expect(sellAnimal(s,1)).not.toBe('')
  expect(sellAnimal(s,2)).not.toBe('')
  expect(s.money).toBe(80)
  expect(buy(s,true)).toBe('')
  expect(s.animals.map(a=>a.id)).toEqual([2,3])
 })
 it('frees a full herd slot and never refunds training value or duplicates cash',()=>{
  const s=initial();s.money=2000
  while(s.animals.length<7)expect(buy(s,true)).toBe('')
  expect(buy(s,false)).not.toBe('')
  expect(trainAnimal(s,7,'efficient')).toBe('')
  const trained=s.animals.at(-1)!,cash=s.money
  expect(sellAnimal(s,trained.id)).toBe('')
  expect(s.money-cash).toBe(salePrice(trained))
  expect(sellAnimal(s,trained.id)).not.toBe('')
  expect(buy(s,false)).toBe('')
  expect(s.animals.at(-1)!.id).toBe(8)
  expect(s.animals.length).toBe(7)
  expect(s.revenue).toBe(0)
 })
 it('migrates the real v1 snapshot and preserves trained animals and their partial meals in v4',()=>{
  const old=decodeSave(readFileSync('tests/fixtures/farm-v0327.json','utf8'))
  expect(old.ok).toBe(true)
  if(!old.ok)throw Error('old save rejected')
  const s=old.data.farm
  expect(s.animals.every(a=>a.trait===undefined)).toBe(true)
  expect(trainAnimal(s,s.animals[0].id,'efficient')).toBe('')
  const a=s.animals[0];a.satiety=mealCapacity(a)
  const raw=encodeSave(s,prefs),parsed=JSON.parse(raw)
  expect(parsed.version).toBe(saveVersion)
  expect(saveVersion).toBe(7)
  const loaded=decodeSave(raw)
  expect(loaded.ok).toBe(true)
  if(!loaded.ok)throw Error('new save rejected')
  expect(loaded.data.farm.animals[0]).toMatchObject({trait:'efficient',satiety:mealCapacity(a)})
  expect(decodeSave(JSON.stringify({...parsed,version:1})).ok).toBe(false)
  for(const trait of ['other',null,1]){
   parsed.farm.animals[0].trait=trait
   expect(decodeSave(JSON.stringify(parsed)).ok).toBe(false)
  }
  parsed.farm.animals[0].trait='fast'
  expect(decodeSave(JSON.stringify(parsed)).ok).toBe(false)
 })
})
