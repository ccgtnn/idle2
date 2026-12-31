import {expect,it} from 'vitest'
import old from './mobile/garden/garden-v100.json'
import {start} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {dose,pairs,offset,traits,sideEffect,slotOf,inventory} from '../src/modules/garden/magic/experiments/catalog'
import {indexOfPair,experiment,plan,feed,growth} from '../src/modules/garden/magic/experiments/rules'
import {recipes,grades,research} from '../src/modules/garden/magic/formula'
import {brew} from '../src/modules/garden/magic/lab'
import {recordSeal} from '../src/modules/garden/magic/trial/seals'
import {stats} from '../src/modules/garden/magic/trial/battle'
import {depart,scout,travel,step,progress,retry} from '../src/modules/garden/magic/journey/route'
const copy=(s:unknown)=>restore(JSON.stringify(s))
function fresh(){
 const s=start(1000)
 s.wings.fill(100,0,17)
 s.caught.fill(true,0,17)
 s.materials.fill(100)
 return s
}
it('all 15 unordered pairs are unique, affect different stats and mature independently',()=>{
 const s=fresh()
 const ids=new Set<number>()
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
  const id=indexOfPair(i,j)
  expect(id).toBe(indexOfPair(j,i))
  ids.add(id)
  const p=pairs[id]
  expect(recipes[traits[p.a]].stat).not.toBe(recipes[traits[p.b]].stat)
  for(const q of [0,1,2]){
   const r=plan(s,id,p.wing)!
   expect(r.q).toBe(q)
   expect(experiment(s,id,p.wing)).toBe(true)
   expect(s.experiments.stock[r.slot-offset]).toBe(1)
   expect(sideEffect(r.sample)?.power).toBe([-18,-8,-3][q])
  }
 }
 expect(ids.size).toBe(15)
 expect(s.materials).toEqual(Array(6).fill(85))
 expect(copy(s)).toEqual(s)
 expect(research(s).level).toBe(0)
})
it('requires the right butterfly after discovery and permits compatible rare wings',()=>{
 const s=fresh()
 for(let k=0;k<3;k++)expect(experiment(s,5,0)).toBe(true)
 expect(plan(s,5,0)?.q).toBe(1)
 expect(plan(s,5,6)?.q).toBe(2)
 expect(plan(s,5,13)?.q).toBe(2)
 expect(experiment(s,5,13)).toBe(true)
 expect(copy(s)).toEqual(s)
})
it('all grades retain both modifiers, only master and archmage can stabilize a positive pair',()=>{
 for(let g=0;g<5;g++)for(const q of [0,1,2]){
  const sample=dose(slotOf(5,q,g))!,b=stats(sample)
  expect(b.energy).toBe(1+grades[g].power/100)
  expect(b.hp>180).toBe(q===2&&g>=3)
  expect(b.hp<180).toBe(q!==2||g<3)
  expect(stats(null).attack).toBe(b.attack)
 }
})
it('fixes the sample at current research, leaves ordinary jobs, bottles and seals alone',()=>{
 const s=fresh()
 s.brews[0]=6;s.brews[1]=6;s.brews[2]=5
 expect(brew(s,0)).toBe(true)
 expect(brew(s,2)).toBe(true)
 const before=structuredClone(s)
 expect(experiment(s,0,5)).toBe(true)
 expect(s.job).toEqual(before.job)
 expect(s.queue).toEqual(before.queue)
 expect(s.brews).toEqual(before.brews)
 expect(s.bottles).toEqual(before.bottles)
 expect(s.experiments.stock[0]).toBe(1)
 s.brews.fill(40)
 s.job=null;s.queue=[]
 expect(dose(inventory(s)[0].k)?.grade).toBe(0)
 expect(recordSeal(s,0,dose(offset)!,[0,0,0,0])).toBe(false)
 expect(copy(s)).toEqual(s)
})
it('rejects invalid inputs and missing ingredients without partial costs',()=>{
 const s=fresh()
 s.materials[0]=0;s.wings[1]=0
 const before=structuredClone(s)
 for(const [id,w] of [[0,0],[5,1],[6,17],[1,21],[1,2.1],[-1,0],[0.5,1],[15,0]])expect(experiment(s,id,w)).toBe(false)
 expect(s).toEqual(before)
})
it('waters only when space is available, does not erase an ordinary tonic',()=>{
 const s=fresh(),p=s.beds[4]!
 experiment(s,0,0)
 p.stored=4;p.tonic=1;p.charges=3
 expect(feed(s,4,offset)).toBe(false)
 expect(feed(s,4,0)).toBe(false)
 p.stored=3
 expect(growth(s,4,offset)).toBe(1)
 expect(feed(s,4,offset)).toBe(true)
 expect(p).toMatchObject({stored:4,tonic:1,charges:3})
 expect(s.watered).toBe(1)
 expect(feed(s,5,offset)).toBe(false)
 expect(copy(s)).toEqual(s)
})
it('reserves no flask when scouting, spends one on travel and preserves the effects after reload',()=>{
 const s=copy(old)!
 experiment(s,5,0)
 const slot=slotOf(5,0,2)
 expect(depart(s)).toBe(true)
 for(const i of [0,0,0,2])step(s,i)
 const before=structuredClone(s)
 scout(s,2,0,slot)
 expect(s).toEqual(before)
 expect(travel(s,2,0,slot)).toBe(true)
 expect(s.experiments.stock[slot-offset]).toBe(0)
 expect(s.bottles).toEqual(before.bottles)
 step(s,0);retry(s)
 const t=copy(s)!
 expect(progress(t.journey.run!)?.s.hp).toBe(148)
 expect(t).toEqual(s)
 t.experiments.stock[slot-offset]=1
 expect(copy(t)).toBeNull()
})
it('upgrades format 15 cleanly, rejects forged stock, out-of-order research and bad schema',()=>{
 const s=fresh()
 const {experiments,...rest}=s
 expect(copy({...rest,version:15})).toEqual(s)
 expect(copy({...s,version:15})).toBeNull()
 for(const k of [1,5,10]){
  const t=structuredClone(s)
  t.experiments.made[k]=1
  expect(copy(t)).toBeNull()
 }
 s.experiments.stock[0]=1
 expect(copy(s)).toBeNull()
 expect(copy({...s,experiments:{made:[],stock:[]}})).toBeNull()
})
