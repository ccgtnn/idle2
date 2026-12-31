import {expect,it} from 'vitest'
import {start,seedling,type Grove} from '../src/modules/garden/magic/state'
import {form,limit} from '../src/modules/garden/magic/catalog'
import {bloom,evolution,waterBonus,plantName} from '../src/modules/garden/magic/evolution'
import {mutate,mutationPlan,prepareMutation} from '../src/modules/garden/magic/gifts'
import {secrets,hour,sail,hive,eye} from '../src/modules/garden/magic/secrets'
import {rareId} from '../src/modules/garden/magic/rare'
import {aim,flight,schedule} from '../src/modules/garden/magic/traps'
import {tick,gather,yieldAt,storePlant,plant} from '../src/modules/garden/magic/grove'
import {brew,brewMs,cancel,forecast,fromSource,irrigate} from '../src/modules/garden/magic/lab'
import {restore} from '../src/modules/garden/magic/save'
const copy=(s:Grove)=>restore(JSON.stringify(s))
function fixture(id=6,e=bloom(id)!.elements[0],gift:1|2=1){
 const s=start(1800000000000)
 s.beds.fill(null)
 const n=s.known.findIndex((_,k)=>form(k)?.element===e)
 s.known[n]=true
 s.beds[4]={...seedling(n,s.clock),path:1,bloom:id,gift,stored:4,tonic:2,charges:3}
 s.journal={step:3,focus:0,active:0,found:[true,true,false,false]}
 s.materials.fill(20)
 s.brews.fill(9)
 s.wings.fill(2,0,17)
 s.caught.fill(true,0,17)
 s.watered=5
 for(let r=0;r<11;r++)s.bottles[r*5]=s.bottles[r*5+1]=1
 s.cages[1].catches=[]
 schedule(s,0);schedule(s,1)
 return s
}
it('offers exactly two choices per form and preserves every lineage, gift and active tonic',()=>{
 for(const f of evolution){
  const choices=secrets.filter(x=>x.blooms.includes(f.id))
  expect(choices).toHaveLength(2)
  for(const e of f.elements)for(const gift of [1,2] as const)for(const x of choices){
   const s=fixture(f.id,e,gift)
   const before=structuredClone(s)
   expect(mutate(s,4,x.id)).toBe(true)
   before.beds[4]!.mutation=x.id
   for(const id of x.vials)before.bottles[id*5]--
   before.materials[x.material]-=8
   expect(s).toEqual(before)
   expect(plantName(s.beds[4]!)).toBe(x.name)
   expect(copy(s)).toEqual(s)
   for(const y of choices)expect(mutate(s,4,y.id)).toBe(false)
   expect(s).toEqual(before)
  }
 }
})
it('checks milestones before payment, counts only elemental species for the sail',()=>{
 for(const x of secrets){
  const s=fixture(x.blooms[0])
  if(x.id===hour)s.brews=s.brews.map((n,i)=>i<5?n:0)
  if(x.id===sail)s.caught.fill(false,7,11)
  if(x.id===hive)s.watered--
  if(x.id===eye)s.journal.found[1]=false
  expect(x.count(s)).toBe(x.target-1)
  const before=structuredClone(s)
  expect(mutate(s,4,x.id)).toBe(false)
  expect(s).toEqual(before)
 }
})
it('never charges for the wrong lineage, missing gift, incomplete materials or missing second vial',()=>{
 for(const change of [(s:Grove)=>s.beds[4]!.gift=0,(s:Grove)=>s.materials[3]=7,(s:Grove)=>s.bottles.fill(0,15,20)]){
  const s=fixture()
  change(s)
  const before=structuredClone(s)
  for(const id of [hive,eye,sail,0,99])expect(mutate(s,4,id)).toBe(false)
  expect(s).toEqual(before)
 }
})
it('applies one clock boost to matching recipes at start, including forecasts and offline completion',()=>{
 const s=fixture()
 s.journal.active=1
 expect(brew(s,1)).toBe(true)
 expect(brew(s,6)).toBe(true)
 const first=s.job!.ready
 expect(mutate(s,4,hour)).toBe(true)
 expect(s.job!.ready).toBe(first)
 expect(brewMs(s,6)).toBe(12600)
 expect(brewMs(s,1)).toBe(12600)
 expect(brewMs(s,3)).toBe(18000)
 const end=forecast(s).ready
 expect(end).toBe(first+12600)
 s.beds[5]={...s.beds[4]!}
 expect(brewMs(s,6)).toBe(12600)
 tick(s,end)
 expect(s.job).toBeNull()
 expect(s.brews[6]).toBe(10)
 storePlant(s,4);storePlant(s,5)
 expect(brewMs(s,1)).toBe(18000)
})
it('keeps the reserved harvest linked through mutation, storage and cancellation',()=>{
 const s=fixture(6,1,2)
 brew(s,1);fromSource(s,4)
 expect(s.beds[4]?.hold).toBe(1)
 expect(mutate(s,4,hour)).toBe(true)
 storePlant(s,4)
 const loaded=copy(s)!
 expect(cancel(loaded,loaded.queue[0])).toBe(true)
 expect(loaded.stock[0].stored).toBe(4)
 expect(loaded.stock[0].hold).toBeUndefined()
 expect(plant(loaded,4,0,true)).toBe(true)
 expect(loaded.beds[4]?.mutation).toBe(hour)
 expect(copy(loaded)).toEqual(loaded)
})
it('changes only local flights, caps catches, and does not stack two sails',()=>{
 const s=fixture(5)
 const id=rareId(5)
 aim(s,0,id)
 s.beds[6]={...s.beds[4]!}
 aim(s,1,id)
 const other=flight(s,1)
 expect(mutate(s,4,sail)).toBe(true)
 s.beds[5]={...s.beds[4]!}
 expect(flight(s,1)).toEqual(other)
 expect(flight(s,0)).toEqual({e:id,delay:24000,count:2})
 tick(s,s.cages[0].next)
 expect(s.cages[0].catches).toEqual([id,id])
 tick(s,s.cages[0].next)
 expect(s.cages[0].catches).toEqual([id,id,id])
})
it('accounts for honey including an amber-producing host and prevents partial harvest at cap',()=>{
 for(const same of [false,true]){
  const s=fixture()
  if(same){s.beds[4]!.id=13;s.known[13]=true}
  const regular=yieldAt(s,4)
  expect(mutate(s,4,hive)).toBe(true)
  expect(yieldAt(s,4)).toBe(regular+8)
  s.materials[3]=limit-7
  const before=structuredClone(s)
  expect(gather(s,4)).toBe(false)
  expect(s).toEqual(before)
  s.materials[3]=0
  expect(gather(s,4)).toBe(true)
  expect(s.materials[3]).toBe(8+(same?regular:0))
  expect(gather(s,4)).toBe(false)
 }
})
it('applies eye to the current and next tonic, including basic honey, never to unwatered harvest',()=>{
 const s=fixture(7)
 expect(mutate(s,4,eye)).toBe(true)
 const p=s.beds[4]!
 expect(waterBonus(p,-1)).toBe(0)
 for(let i=0;i<11;i++)expect(waterBonus(p,i)).toBe(10)
 const total=yieldAt(s,4)
 gather(s,4)
 p.stored=4
 expect(yieldAt(s,4)).toBe(total-30)
 expect(irrigate(s,4,0)).toBe(true)
 expect(yieldAt(s,4)).toBe(total)
})
it('rejects invalid saved mutations, forged legacy fields and missing brew history',()=>{
 const s=fixture()
 mutate(s,4,hive)
 for(const patch of [{mutation:0},{mutation:sail},{mutation:5},{mutation:null},{gift:0}]){
  const bad=structuredClone(s)
  Object.assign(bad.beds[4]!,patch)
  expect(copy(bad)).toBeNull()
 }
 expect(restore(JSON.stringify({...s,version:6}))).toBeNull()
 expect(copy({...s,watered:4})).toBeNull()
 s.brews[0]=1
 expect(copy(s)).toBeNull()
})
it('prepares only missing potions without repeating a queued order or committing a mutation',()=>{
 const s=fixture()
 s.bottles.fill(0)
 expect(prepareMutation(s,4,eye)).toBe(false)
 expect(mutationPlan(s,4,hive)?.ids).toEqual([0,3])
 expect(prepareMutation(s,4,hive)).toBe(true)
 expect(prepareMutation(s,4,hive)).toBe(false)
 expect(s.beds[4]?.mutation).toBeUndefined()
 expect(mutate(s,4,hive)).toBe(false)
 tick(s,forecast(s).ready)
 expect(mutate(s,4,hive)).toBe(true)
 expect(copy(s)).toEqual(s)
})

import {surge,surgePlan} from '../src/modules/garden/magic/surge'
function burst(s:Grove,item=0){
 return surge(s,4,item,surgePlan(s,4,item)?.text??'')
}
it('hour completes three jobs in order and leaves the fourth brewing',()=>{
 const s=fixture()
 expect(mutate(s,4,hour)).toBe(true)
 expect(burst(s)).toBe(false)
 for(const id of [1,2,3,4])expect(brew(s,id)).toBe(true)
 const before=structuredClone(s)
 expect(surge(s,4,0,'stale')).toBe(false)
 expect(s).toEqual(before)
 expect(burst(s)).toBe(true)
 expect(s.brews.slice(1,5)).toEqual([10,10,10,9])
 expect(s.job?.id).toBe(4)
 expect(s.queue).toEqual([])
 expect(copy(s)).toEqual(s)
})
it('sail adds exactly one rare catch, respects bait and capacity',()=>{
 const s=fixture(5)
 expect(mutate(s,4,sail)).toBe(true)
 const c=s.cages[0]
 c.bait=1
 expect(burst(s)).toBe(false)
 delete c.bait
 c.catches=[0,0,0]
 expect(burst(s)).toBe(false)
 c.catches.pop()
 expect(burst(s)).toBe(true)
 expect(c.catches).toEqual([0,0,rareId(5)])
 expect(c.next).toBe(0)
 expect(copy(s)).toEqual(s)
})
it('hive respects capacity, adjacency and recovery across nursery and reload',()=>{
 const s=fixture()
 expect(mutate(s,4,hive)).toBe(true)
 expect(burst(s)).toBe(false)
 for(const i of [5,6,8,9])s.beds[i]=seedling(0,s.clock)
 schedule(s,1)
 s.beds[8]!.stored=3
 expect(burst(s)).toBe(true)
 expect([4,5,6,8,9].map(i=>s.beds[i]!.stored)).toEqual([2,2,0,4,0])
 expect(burst(s)).toBe(false)
 const end=s.clock+90000
 expect(storePlant(s,4)).toBe(true)
 expect(plant(s,4,0,true)).toBe(true)
 expect(s.beds[4]!.next).toBe(end)
 expect(copy(s)).toEqual(s)
 tick(s,end-1)
 expect(s.beds[4]!.stored).toBe(2)
 tick(s,end)
 expect(s.beds[4]!.stored).toBe(3)
})
it('eye consumes all ordinary charges only if the chosen resource fits',()=>{
 const s=fixture(7)
 expect(mutate(s,4,eye)).toBe(true)
 s.materials[3]=limit-14
 const before=structuredClone(s)
 expect(burst(s,3)).toBe(false)
 expect(burst(s,-1)).toBe(false)
 expect(s).toEqual(before)
 s.materials[3]--
 expect(burst(s,3)).toBe(true)
 expect(s.materials[3]).toBe(limit)
 expect(s.beds[4]).toMatchObject({charges:0,tonic:-1,stored:2})
 expect(copy(s)).toEqual(s)
})
import {infuse} from '../src/modules/garden/magic/care/rules'
it('the eye cannot consume an unfinished living infusion',()=>{
 const s=fixture(7)
 expect(mutate(s,4,eye)).toBe(true)
 const p=s.beds[4]!
 p.charges=0
 p.tonic=-1
 expect(infuse(s,4,5,1)).toBe(true)
 const before=structuredClone(s)
 expect(burst(s,2)).toBe(false)
 expect(s).toEqual(before)
 expect(copy(s)).toEqual(s)
})
