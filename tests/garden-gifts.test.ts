import {expect,it} from 'vitest'
import {start,seedling,type Grove} from '../src/modules/garden/magic/state'
import {form,limit,maxClock} from '../src/modules/garden/magic/catalog'
import {evolution} from '../src/modules/garden/magic/evolution'
import {rareId,species,compatible} from '../src/modules/garden/magic/rare'
import {awaken,requirements} from '../src/modules/garden/magic/gifts'
import {aim,emptyCage,flight,schedule,visitors} from '../src/modules/garden/magic/traps'
import {tick,gather,gatherAll,storePlant,plant} from '../src/modules/garden/magic/grove'
import {brew,fromSource,research,recipes} from '../src/modules/garden/magic/lab'
import {restore} from '../src/modules/garden/magic/save'
const copy=(s:Grove)=>restore(JSON.stringify(s))!
function fixture(id=6,e=1){
 const s=start(1800000000000)
 s.beds.fill(null)
 const n=s.known.findIndex((_,k)=>form(k)?.element===e)
 s.known[n]=true
 s.beds[4]={...seedling(n,s.clock),path:1,bloom:id,stored:4}
 s.materials.fill(20)
 s.brews[id]=2;s.brews[e]=2
 s.bottles[id*5]=s.bottles[e*5]=1
 s.cages[1].catches=[]
 schedule(s,0);schedule(s,1)
 return s
}
it('supports either gift for every origin in isolation with no repeat spending',()=>{
 for(const f of evolution)for(const e of f.elements)for(const k of [1,2] as const){
  const s=fixture(f.id,e)
  expect(f.id).not.toBe(e)
  const cost=requirements(s,4,k)!
  expect(awaken(s,4,k)).toBe(true)
  for(const {k,amount} of cost.items)expect(s.materials[k]).toBe(20-amount)
  expect(s.bottles.every(x=>!x)).toBe(true)
  const old=structuredClone(s)
  expect(awaken(s,4,k===1?2:1)).toBe(false)
  expect(s).toEqual(old)
  expect(copy(s)).toEqual(old)
 }
})
it('rejects missing bottles, insufficient materials and immature plants atomically',()=>{
 for(const change of [(s:Grove)=>s.bottles[30]=0,(s:Grove)=>s.bottles[5]=0,(s:Grove)=>s.materials[0]=5,
 (s:Grove)=>s.materials[4]=2,(s:Grove)=>s.beds[4]!.bloom=0]){
  const s=fixture()
  change(s)
  const old=structuredClone(s)
  expect(awaken(s,4,1)).toBe(false)
  expect(s).toEqual(old)
 }
})
it('catches all six rare species and makes exactly two bottles from either recipe for one research credit',()=>{
 for(const f of evolution){
  const wing=rareId(f.id)
  const s=fixture(f.id,f.elements[0])
  expect(aim(s,0,wing)).toBe(false)
  awaken(s,4,1)
  expect(aim(s,0,wing)).toBe(true)
  expect(flight(s,0).delay).toBe(32000)
  tick(s,s.clock+31999)
  expect(emptyCage(s,0)).toBe(false)
  tick(s,s.clock+1);emptyCage(s,0)
  expect(s.wings[wing]).toBe(1)
  const v=species(wing)!
  for(const id of [v.flower,v.second]){
   const x=copy(s),count=research(x).count
   const slot=id*5+research(x).level
   expect(compatible(wing,0)).toBe(false)
   expect(brew(x,0,wing)).toBe(false)
   expect(brew(x,id,wing)).toBe(true)
   expect(x.materials[recipes[id].a]).toBe(s.materials[recipes[id].a]-1)
   expect(x.wings[wing]).toBe(0)
   const y=copy(x)
   tick(y,y.clock+60000);tick(y,y.clock+60000)
   expect(y.bottles[slot]).toBe(s.bottles[slot]+2)
   expect(research(y).count).toBe(count+1)
   expect(copy(y)).toEqual(y)
  }
 }
})
it('preserves source reserves through bulk collection, allows manual harvest and queues just one job',()=>{
 const s=fixture()
 awaken(s,4,2)
 const prev=structuredClone(s)
 gatherAll(s)
 expect(s).toEqual(prev)
 expect(fromSource(s,4)).toBe(true)
 expect(s.materials).toEqual(prev.materials)
 expect(s.wings).toEqual(prev.wings)
 expect(fromSource(s,4)).toBe(false)
 tick(s,s.clock+125000)
 expect(s.bottles[30]).toBe(1)
 expect(gather(s,4)).toBe(true)
 expect(fromSource(s,4)).toBe(false)
 expect(copy(s)).toEqual(s)
})
it('retargets after storage and keeps rare captures and full inventory safe',()=>{
 const s=fixture(),wing=rareId(6)
 awaken(s,4,1);aim(s,0,wing)
 tick(s,s.clock+32000);storePlant(s,4)
 expect(s.cages[0].target).toBe(-1)
 expect(copy(s)).toEqual(s)
 emptyCage(s,0)
 plant(s,7,0,true)
 expect(visitors(s,1)).toContain(wing)
 s.bottles[30]=limit-1
 expect(brew(s,6,wing)).toBe(false)
 expect(s.wings[wing]).toBe(1)
})
it('rejects invalid gifts and excess yield, and supports maximum timestamps',()=>{
 const s=fixture()
 s.beds[4]!.bloom=0;s.beds[4]!.gift=1
 expect(copy(s)).toBeNull()
 const x=fixture()
 x.twins[6]=4
 expect(copy(x)).toBeNull()
 x.twins[6]=0
 x.clock=maxClock
 awaken(x,4,1);aim(x,0,11)
 expect(copy(x)).toEqual(x)
})
