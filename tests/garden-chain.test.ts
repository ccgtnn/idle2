import {evaluate} from '../src/modules/garden/magic/chain/puzzles'
import {it,expect} from 'vitest'
import {start,seedling,type Grove} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {limit} from '../src/modules/garden/magic/catalog'
import {bulkPreview,setReserve,gather,gatherAll,yieldAt} from '../src/modules/garden/magic/harvest'
import {storePlant,plant,swap,tick} from '../src/modules/garden/magic/grove'
import {infuse} from '../src/modules/garden/magic/care/rules'
import {fromSource,brew} from '../src/modules/garden/magic/queue'
import {schedule} from '../src/modules/garden/magic/traps'
import {linked,stepFor,previewChain,runChain,type Step} from '../src/modules/garden/magic/chain/rules'
import {practiceGarden} from '../src/modules/garden/magic/chain/practice'

const copy=(v:unknown)=>restore(JSON.stringify(v))
function fixture(){
 const s=start(1000)
 s.beds.fill(null)
 s.beds[4]={...seedling(1,s.clock),path:1,bloom:6,gift:1,mutation:3,stored:4}
 s.known[1]=true
 s.brews.fill(12)
 s.watered=5
 s.cages[1].catches=[]
 schedule(s,0)
 schedule(s,1)
 return s
}
function compose(s:Grove,order:number[]){
 const steps:Step[]=[]
 for(const i of order){
  const step=stepFor(previewChain(s,steps)!.result,i,4)
  expect(step).toBeTruthy()
  steps.push(step!)
 }
 return steps
}
it('an optional two-portion reserve follows the plant, and explicit harvest can use it',()=>{
 const s=fixture()
 expect(copy(s)).toEqual(s)
 expect(setReserve(s,4,true)).toBe(true)
 expect(bulkPreview(s)).toMatchObject({gains:[2,0,0,4,0,0],total:6,reserved:2,blocked:0})
 expect(gatherAll(s)).toBe(true)
 expect(s.beds[4]?.stored).toBe(2)
 expect(bulkPreview(s).total).toBe(0)
 expect(gatherAll(s)).toBe(false)
 expect(s.materials).toEqual([3,1,1,5,1,1])
 expect(swap(s,4,7)).toBe(true)
 expect(storePlant(s,7)).toBe(true)
 expect(copy(s)).toEqual(s)
 expect(plant(s,6,0,true)).toBe(true)
 expect(s.beds[6]?.reserve).toBe(true)
 expect(gather(s,6)).toBe(true)
 expect(s.beds[6]?.stored).toBe(0)
 expect(s.materials).toEqual([5,1,1,9,1,1])
 expect(setReserve(s,6,false)).toBe(true)
 expect(s.beds[6]).not.toHaveProperty('reserve')
 expect(copy(s)).toEqual(s)
})
it('reserved portions do not consume irrigation charges or earn care XP',()=>{
 const s=fixture()
 const p=s.beds[4]!
 s.bottles[0]=1
 s.wings[0]=1
 expect(infuse(s,4,0,0)).toBe(true)
 setReserve(s,4,true)
 const old=structuredClone(s)
 const plan=bulkPreview(s)
 expect(s).toEqual(old)
 expect(plan.total).toBe(10)
 expect(gatherAll(s)).toBe(true)
 expect(p.care?.xp).toEqual([4,0,0])
 expect(p.charges).toBe(1)
 expect(copy(s)).toEqual(s)
 expect(gatherAll(s)).toBe(false)
 expect(gather(s,4)).toBe(true)
 expect(p.care?.xp).toEqual([6,0,0])
 expect(p.charges).toBe(0)
 expect(copy(s)).toEqual(s)
})
it('preview accounts for shared resource capacity and the hive bonus atomically',()=>{
 const s=fixture()
 s.beds[5]=structuredClone(s.beds[4])
 s.materials[3]=limit-4
 setReserve(s,4,true)
 const {gains,blocked}=bulkPreview(s)
 expect(gains).toEqual([2,0,0,4,0,0])
 expect(blocked).toBe(1)
 expect(gatherAll(s)).toBe(true)
 expect(s.beds[5]?.stored).toBe(4)
 expect(gather(s,5)).toBe(false)
 expect(s.materials[0]).toBe(3)
})
it('never auto-harvests living sources, rejects foreign flags and leaves old defaults intact',()=>{
 const s=fixture()
 expect(bulkPreview(s).total).toBe(yieldAt(s,4))
 const p=s.beds[4]!
 p.gift=2
 expect(setReserve(s,4,true)).toBe(false)
 expect(gatherAll(s)).toBe(false)
 expect(bulkPreview(s).total).toBe(0)
 p.reserve=true
 expect(copy(s)).toBeNull()
 p.gift=1
 delete p.mutation
 expect(copy(s)).toBeNull()
 expect(setReserve(start(0),4,true)).toBe(false)
})
it('hive enables the next action, the preview is pure and a full rehearsal has three links',()=>{
 const s=practiceGarden()
 const original=structuredClone(s)
 expect(stepFor(s,5,4)).toBeNull()
 const steps=compose(s,[4,5,9,8])
 const {saved,result}=previewChain(s,steps)!
 expect(saved).toEqual([15,30,30,15])
 expect(evaluate(0,s,steps)?.won).toBe(true)
 expect(s).toEqual(original)
 expect(runChain(s,steps)).toBe(true)
 expect(s).toEqual(result)
 expect(s.brews.slice(0,5)).toEqual([1,0,0,1,1])
 expect(s.materials[4]).toBe(original.materials[4]+15)
 expect(s.cages[0].catches).toEqual([12])
 expect(runChain(s,steps)).toBe(false)
 tick(s,59999)
 expect(s.beds[5]?.stored).toBe(0)
 tick(s,60000)
 expect(s.beds[5]?.stored).toBe(1)
})
it('different forms must share a side, never a diagonal or the path',()=>{
 const s=practiceGarden()
 expect(linked(s,4,5)).toBe(true)
 expect(linked(s,4,9)).toBe(false)
 s.beds[6]=s.beds[4]
 expect(linked(s,5,6)).toBe(false)
 s.beds[5]=s.beds[4]
 expect(linked(s,4,5)).toBe(false)
})
it('stale last step, out-of-order, duplicate or oversize chains spend nothing',()=>{
 const s=practiceGarden(),steps=compose(s,[4,5,9,8])
 for(const order of [[],[steps[0],steps[0]],steps.slice().reverse(),[...steps,steps[0]]]){
  const before=structuredClone(s)
  expect(runChain(s,order)).toBe(false)
  expect(s).toEqual(before)
 }
 s.job=null
 s.queue=[]
 const before=structuredClone(s)
 expect(runChain(s,steps)).toBe(false)
 expect(s).toEqual(before)
})
it('the queue projection cannot release a real nursery hold before activation',()=>{
 const s=fixture()
 const p=s.beds[4]!
 p.mutation=1
 p.stored=2
 const source={...p,gift:2 as const,stored:4}
 s.beds[5]=source
 s.wings[0]=1
 expect(brew(s,0)).toBe(true)
 expect(fromSource(s,5)).toBe(true)
 expect(storePlant(s,5)).toBe(true)
 const before=structuredClone(s)
 const steps=compose(s,[4])
 const predicted=previewChain(s,steps)!.result
 expect(predicted.stock[0].hold).toBeUndefined()
 expect(s).toEqual(before)
 expect(s.stock[0].hold).toBe(1)
 expect(runChain(s,steps)).toBe(true)
 expect(s).toEqual(predicted)
 expect(copy(s)).toEqual(s)
})
it('eye reserve protects ordinary charges, but permits excess crops for living care',()=>{
 const s=practiceGarden()
 const p=s.beds[9]!
 p.stored=4
 expect(setReserve(s,9,true)).toBe(true)
 expect(bulkPreview(s).byBed[9]).toBe(0)
 gatherAll(s)
 expect(p).toMatchObject({stored:4,charges:3})
 expect(stepFor(s,9,3)).toBeTruthy()
 expect(gather(s,9)).toBe(true)
 expect(p.charges).toBe(0)
 s.wings[1]=1
 s.bottles[5]=1
 expect(infuse(s,9,5,1)).toBe(true)
 p.stored=4
 expect(bulkPreview(s).byBed[9]).toBeGreaterThan(0)
 expect(gatherAll(s)).toBe(true)
 expect(p).toMatchObject({stored:2,charges:1})
})
