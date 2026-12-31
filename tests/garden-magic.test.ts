import {it,expect} from 'vitest'
import {start,type Grove} from '../src/modules/garden/magic/state'
import {tree,title,wings,form,bank,limit,sum} from '../src/modules/garden/magic/catalog'
import {plant,storePlant,swap,tick,expand,gather,gatherAll,evolve,specialize,yieldAt} from '../src/modules/garden/magic/grove'
import {aim,full,emptyCage,improve,flight,visitors} from '../src/modules/garden/magic/traps'
import {brew,irrigate,teamEffect,research,recipes,brewMs} from '../src/modules/garden/magic/lab'
import {labBoost,has,cap,element} from '../src/modules/garden/magic/traits'
import {restore} from '../src/modules/garden/magic/save'
import {compost} from '../src/modules/garden/magic/supplies'
const t=1800000000000
const copy=(s:Grove)=>restore(JSON.stringify(s))!
it('offers 18 branches with 36 attainable paths, every element and every recipe',()=>{
 const all=new Set<number>()
 expect(new Set(Array.from({length:24},(_,i)=>title(i))).size).toBe(24)
 for(const [k,rows] of tree.entries()){
  expect(new Set(rows.map(r=>r.element)).size).toBe(3)
  for(const [j,f] of rows.entries()){
   expect(new Set([f.passive,...f.paths]).size).toBe(3)
   expect(f.cost).not.toBe(k)
   all.add(f.element)
   for(const path of [1,2] as const){
    const s=start(t),i=s.beds.findIndex(p=>p?.id===4*k),side=bank(i)
    gatherAll(s)
    expect(evolve(s,i,4*k+1+j)).toBe(true)
    expect(evolve(s,i,4*k+1+j)).toBe(false)
    expect(has(s.beds[i],f.passive)).toBe(true)
    expect(aim(s,side,f.element)).toBe(true)
    expect(specialize(s,i,path)).toBe(false)
    tick(s,t+16000)
    expect(emptyCage(s,side)).toBe(true)
    expect(brew(s,f.element)).toBe(true)
    tick(s,t+41000)
    expect(specialize(s,i,path)).toBe(true)
    expect(specialize(s,i,path===1?2:1)).toBe(false)
    expect(has(s.beds[i],f.paths[path-1])).toBe(true)
    expect(sum(s.bottles)).toBe(0)
    expect(copy(s)).toEqual(s)
   }
  }
 }
 expect(all.size).toBe(10);expect(wings.length).toBe(recipes.length)
})
it('keeps the two banks independent and retires targets when their host leaves',()=>{
 const s=start(t)
 expect(aim(s,0,1)).toBe(false)
 evolve(s,4,1)
 expect(aim(s,0,1)).toBe(true)
 expect(aim(s,1,1)).toBe(false)
 expect(flight(s,0).delay).toBe(8000)
 tick(s,t+7999)
 expect(emptyCage(s,0)).toBe(false)
 tick(s,t+8000)
 expect(s.cages[0].catches).toEqual([1])
 expect(swap(s,4,7)).toBe(true)
 expect(s.cages[0].target).toBe(-1)
 expect(visitors(s,1)).toContain(1)
 expect(emptyCage(s,0)).toBe(true)
 expect(emptyCage(s,0)).toBe(false)
 expect(s.wings[1]).toBe(1)
})
it('limits offline catches, including double visits at the final slot',()=>{
 const s=start(t)
 evolve(s,7,18)
 aim(s,1,4);emptyCage(s,1)
 tick(s,t+16000)
 expect(s.cages[1].catches).toEqual([4,4])
 tick(s,t+365*86400000)
 expect(s.cages[1].catches).toEqual([4,4,4])
 expect(s.cages.every(full)).toBe(true)
 const next=copy(s)
 expect(emptyCage(next,1)).toBe(true)
 tick(next,t)
 expect(emptyCage(next,1)).toBe(false)
 expect(next.wings[4]).toBe(3)
 expect(next.beds[4]?.stored).toBe(4)
})
it('never respawns after moving all plants out and respects cage upgrades',()=>{
 const s=start(t)
 for(const i of [4,5,8])storePlant(s,i)
 tick(s,t+100000)
 expect(s.cages[0].next).toBe(0);expect(emptyCage(s,0)).toBe(false)
 expect(improve(s,0)).toBe(false)
 s.materials.fill(10)
 expect(improve(s,0)).toBe(true);expect(improve(s,0)).toBe(true);expect(improve(s,0)).toBe(false)
 expect(s.materials[0]).toBe(1)
 expect(plant(s,4,0,true)).toBe(true)
 tick(s,t+200000)
 expect(s.cages[0].catches).toHaveLength(9)
 expect(copy(s)).toEqual(s)
})
it('applies local symbiosis only orthogonally, never across the alley',()=>{
 const s=start(t)
 evolve(s,4,3)
 expect(yieldAt(s,5)).toBe(2)
 expect(yieldAt(s,8)).toBe(2)
 expect(yieldAt(s,6)).toBe(1)
 swap(s,4,5)
 expect(yieldAt(s,6)).toBe(1)
 expect(yieldAt(s,8)).toBe(1)
})
it('caps catalysts, dew storage and extra yield separately',()=>{
 const s=start(t)
 s.materials.fill(20)
 evolve(s,4,2);evolve(s,5,13);evolve(s,6,5);evolve(s,10,21);evolve(s,8,9)
 expect(labBoost(s)).toBe(60)
 expect(brewMs(s,1)).toBe(9600)
 expect(yieldAt(s,8)).toBe(3)
 tick(s,t+300000)
 expect(cap(s,1)).toBe(6)
 expect(s.beds[10]?.stored).toBe(6)
 expect(s.beds[5]?.stored).toBe(4)
})
it('checks costs before spending, and resolves a pending flask exactly once',()=>{
 const s=start(t),before=JSON.stringify(s)
 expect(brew(s,0)).toBe(false)
 expect(evolve(s,4,19)).toBe(false)
 expect(plant(s,12,0)).toBe(false)
 expect(JSON.stringify(s)).toBe(before)
 emptyCage(s,1)
 expect(brew(s,0)).toBe(true)
 expect(brew(s,0)).toBe(false)
 expect(s.materials[5]).toBe(0);expect(s.wings[0]).toBe(0)
 const resumed=copy(s)
 tick(resumed,t+12000);tick(resumed,t+50000)
 expect(resumed.bottles[0]).toBe(1)
 expect(resumed.brews[0]).toBe(1)
 expect(irrigate(resumed,4,0)).toBe(true)
 expect(irrigate(resumed,4,0)).toBe(false)
 expect(yieldAt(resumed,4)).toBe(6)
 expect(gather(resumed,4)).toBe(true);expect(gather(resumed,4)).toBe(false)
 expect(resumed.beds[4]?.charges).toBe(1)
})
it('keeps early brews harmful and never upgrades old bottles when learning',()=>{
 const s=start(t)
 for(let i=0;i<180;i++){
  const e=i%9
  s.materials.fill(20);s.wings[e]=1;s.caught[e]=true
  expect(research(s).level).toBeLessThan(3)
  expect(teamEffect(e,research(s).level)).toContain('−')
  expect(brew(s,e)).toBe(true)
  tick(s,s.clock+24000)
 }
 expect(research(s).level).toBe(3)
 expect(s.bottles[0]).toBeGreaterThan(0)
 expect(teamEffect(0,3)).toContain('+5%')
 expect(copy(s)).toEqual(s)
 s.brews[0]=450
 expect(research(s).level).toBe(3)
 s.brews[9]=s.brews[10]=1
 expect(research(s).level).toBe(4)
})
it('allows storage, alternate specimens and optional external supply without duplicating',()=>{
 const s=start(t)
 evolve(s,4,1)
 expect(storePlant(s,4)).toBe(true)
 expect(storePlant(s,4)).toBe(false)
 expect(plant(s,4,0)).toBe(true)
 expect(evolve(s,4,2)).toBe(true)
 expect(plant(s,9,0,true)).toBe(true)
 expect(plant(s,11,0,true)).toBe(false)
 expect(element(s.beds[9]!)).toBe(1)
 expect(element(s.beds[4]!)).toBe(2)
 s.supply=0
 expect(expand(s)).toBe(false)
 s.materials[0]=6
 for(let n=0;n<6;n++)expect(compost(s,0)).toBe(true)
 s.materials.fill(4)
 expect(expand(s)).toBe(true);expect(expand(s)).toBe(true);expect(expand(s)).toBe(false)
 expect(s.size).toBe(16);expect(s.supply).toBe(4)
})
it('does not accept malformed or future snapshots',()=>{
 const s=start(t)
 for(const bad of [null,{}, {version:18},{extra:1},{supply:-1},{supply:limit+1},{cages:[s.cages[0]]},{stock:[{id:77}]},{bottles:[1]},{job:{id:0,ready:t,grade:3}},{known:[]},{materials:[]}]){
  expect(restore(JSON.stringify(bad===null||!Object.keys(bad).length?bad:{...s,...bad}))).toBeNull()
 }
 expect(restore('broken')).toBeNull()
 expect(form(0)).toBeUndefined()
})
it('summons a water visitor through adjacent ice and fire, loses it on separation',()=>{
 const s=start(t)
 evolve(s,4,1)
 evolve(s,5,13)
 expect(visitors(s,0)).toContain(6)
 expect(aim(s,0,6)).toBe(true)
 tick(s,t+16000)
 expect(s.cages[0].catches).toEqual([6])
 swap(s,5,9)
 expect(visitors(s,0)).not.toContain(6)
 expect(s.cages[0].target).toBe(-1)
 expect(copy(s)).toEqual(s)
})
it('compost spends exactly one chosen ingredient, refuses repeats and overflow',()=>{
 const s=start(t)
 expect(compost(s,2)).toBe(true)
 expect(s.materials).toEqual([1,1,0,1,1,1])
 expect(s.supply).toBe(14)
 for(const id of [-1,2,6,1.5,NaN])expect(compost(s,id)).toBe(false)
 s.supply=999998
 expect(compost(s,0)).toBe(false)
 expect(s.materials[0]).toBe(1)
 expect(s.supply).toBe(999998)
})
