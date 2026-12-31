import {expect,it} from 'vitest'
import {form} from '../src/modules/garden/magic/catalog'
import {evolution,develop,options,price} from '../src/modules/garden/magic/evolution'
import {plant,storePlant,yieldAt,gather} from '../src/modules/garden/magic/grove'
import {aim,flight,visitors,schedule} from '../src/modules/garden/magic/traps'
import {irrigate} from '../src/modules/garden/magic/lab'
import {start,seedling,type Grove} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
const t=1800000000000
const copy=(s:Grove)=>restore(JSON.stringify(s))
function alone(n=1,id=6){
 const s=start(t)
 s.beds.fill(null)
 const f=seedling(n,t)
 f.path=2;f.stored=2
 s.beds[4]=f
 s.known[n]=true
 s.brews[id]=s.bottles[id*5]=2
 s.materials.fill(5)
 schedule(s,0);schedule(s,1)
 return s
}
it('offers multiple independent paths for all 18 forms and spends only the displayed price',()=>{
 const all=new Set<number>()
 for(let n=0;n<24;n++)if(form(n)){
  const paths=options(seedling(n,t))
  expect(paths.length).toBeGreaterThanOrEqual(2)
  for(const {id,cost} of paths){
   all.add(id)
   const s=alone(n,id)
   const old=structuredClone(s)
   expect(price(s,id).ready).toBe(true)
   expect(develop(s,4,id)).toBe(true)
   old.beds[4]!.bloom=id
   old.bottles[id*5]--
   old.materials[cost[0]]-=3
   old.materials[cost[1]]-=2
   expect(develop(s,4,id)).toBe(false)
   expect(s).toEqual(old)
   expect(copy(s)).toEqual(old)
  }
 }
 expect(all.size).toBe(evolution.length)
})
it('fails atomically for insufficient ingredients, missing potion, invalid choice or missing specialization',()=>{
 for(const change of [(s:Grove)=>s.materials[0]=2,(s:Grove)=>s.materials[4]=1,(s:Grove)=>s.bottles[30]=0,
  (s:Grove)=>s.beds[4]!.path=0,(s:Grove)=>s.beds[4]!.id=2]){
  const s=alone()
  change(s)
  const old=structuredClone(s)
  expect(develop(s,4,6)).toBe(false)
  expect(develop(s,4,44)).toBe(false)
  expect(s).toEqual(old)
 }
})
it('keeps the extra catch without neighbours and through the nursery',()=>{
 const s=alone()
 develop(s,4,6)
 expect(aim(s,0,6)).toBe(true)
 expect(flight(s,0).count).toBe(2)
 storePlant(s,4)
 expect(visitors(s,0)).not.toContain(6)
 expect(copy(s)).toEqual(s)
 plant(s,11,0,true)
 expect(visitors(s,1)).toContain(6)
 expect(copy(s)).toEqual(s)
})
it('grants six per watered harvest and spends lower grades first',()=>{
 const s=alone()
 s.bottles[30]=1;s.bottles[31]=1
 s.brews[1]=10;s.brews[2]=10
 develop(s,4,6)
 expect(s.bottles[30]).toBe(0)
 const before=yieldAt(s,4)
 expect(irrigate(s,4,31)).toBe(true)
 expect(yieldAt(s,4)).toBe(before+12)
 expect(gather(s,4)).toBe(true)
 expect(s.beds[4]?.charges).toBe(2)
 expect(copy(s)).toEqual(s)
})
it('migrates old forms in storage or on the lawn without charging, rejects malformed data',()=>{
 for(const stored of [true,false]){
  const s=alone()
  develop(s,4,6)
  if(stored)storePlant(s,4)
  const old=JSON.parse(JSON.stringify(s))
  old.version=3
  delete old.experiments;delete old.sky;delete old.net;delete old.journey;delete old.seals;delete old.hunts;delete old.queue;delete old.twins;old.wings.length=old.caught.length=11
  const p=stored?old.stock[0]:old.beds[4]
  p.hybrid=p.bloom;delete p.bloom;delete p.gift
  expect(copy(old)).toEqual(s)
  p.hybrid=33
  expect(copy(old)).toBeNull()
  delete p.hybrid
  expect(copy(old)).toBeNull()
 }
})
