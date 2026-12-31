import {withSky} from './mobile/garden/sky-migration.mjs'
import {it,expect} from 'vitest'
import old from './mobile/garden/garden-v130.json'
import {restore} from '../src/modules/garden/magic/save'
import {start,type Grove} from '../src/modules/garden/magic/state'
import {activate,rank,points} from '../src/modules/garden/magic/care/effects'
import {infuse,preview} from '../src/modules/garden/magic/care/rules'
import {gather,gatherAll,evolve,storePlant,plant,swap,yieldAt} from '../src/modules/garden/magic/grove'
import {irrigate,research,recipes} from '../src/modules/garden/magic/lab'
import {limit} from '../src/modules/garden/magic/catalog'
import {flight,aim,capture} from '../src/modules/garden/magic/traps'
import {assign,profile} from '../src/modules/garden/magic/trial/squad'
import {depart} from '../src/modules/garden/magic/journey/route'
const copy=(v:unknown)=>restore(JSON.stringify(v))
function sample(){
 const s=start(1000)
 expect(evolve(s,4,1)).toBe(true)
 s.materials.fill(40)
 s.brews.fill(10)
 s.bottles=s.bottles.map((_,k)=>k%5?0:10)
 s.wings.fill(30,0,17)
 s.caught.fill(true,0,17)
 return s
}
function dose(s:Grove,id:number,wing=0){
 const p=s.beds[4]!
 expect(infuse(s,4,id*5,wing)).toBe(true)
 p.stored=3
 expect(gather(s,4)).toBe(true)
}
it('loads the 13 export and keeps the ongoing expedition independent of new care',()=>{
 const s=copy(old)!
 expect(s).toEqual({...old,...withSky(old)})
 expect(gather(s,5)).toBe(true)
 expect(infuse(s,4,17,13)).toBe(true)
 expect(gather(s,4)).toBe(true)
 expect(s.beds[4]?.care?.xp).toEqual([9,0,0])
 expect(s.beds[4]?.charges).toBe(2)
 expect(s.journey).toEqual(old.journey)
 expect(copy(s)).toEqual(s)
 expect(copy({...s,version:13})).toBeNull()
})
it('all eleven formulas use another family and one flask of the chosen quality, keeping research unchanged',()=>{
 for(const [id,r] of recipes.entries()){
  const s=sample(),k=id*5+2
  s.bottles[id*5]--
  s.bottles[k]++
  const before=research(s),item=r.a===0?r.b:r.a
  expect(item).not.toBe(0)
  expect(preview(s,s.beds[4]!,k,id)).toMatchObject({item,charges:5,rate:2,ready:true,path:[1,2,1,1,3,3,2,3,3,1,2][id]})
  expect(infuse(s,4,k,id)).toBe(true)
  expect(s.bottles.slice(id*5,id*5+5)).toEqual([9,0,0,0,0])
  expect(s.materials[item]).toBe(39)
  expect(s.wings[id]).toBe(29)
  expect(s.watered).toBe(1)
  expect(research(s)).toEqual(before)
  expect(copy(s)).toEqual(s)
 }
})
it('blocks legends, missing stock, invalid indices, base plants and a second watering atomically',()=>{
 const s=sample()
 for(const [i,k,w] of [[5,0,0],[4,1,0],[4,0,17],[4,0,-1],[4,0,2.5],[4,2.1,0],[4,55,0],[1,0,0]]){
  const before=structuredClone(s)
  expect(infuse(s,i,k,w)).toBe(false)
  expect(s).toEqual(before)
 }
 s.materials[3]=0
 expect(infuse(s,4,0,0)).toBe(false)
 s.materials[3]=1
 s.wings[0]=0
 expect(infuse(s,4,0,0)).toBe(false)
 s.wings[0]=1
 expect(infuse(s,4,0,0)).toBe(true)
 const before=structuredClone(s)
 expect(infuse(s,4,5,1)).toBe(false)
 expect(irrigate(s,4,5)).toBe(false)
 expect(s).toEqual(before)
})
it('locks in the catch bonus, rejects overflow and keeps remaining doses in the nursery',()=>{
 const s=sample(),p=s.beds[4]!
 expect(infuse(s,4,15,13)).toBe(true)
 s.net.best[13]=3
 s.materials[0]=limit
 expect(gather(s,4)).toBe(false)
 expect(points(p,1)).toBe(0)
 expect(p.charges).toBe(3)
 s.materials[0]=0
 expect(gather(s,4)).toBe(true)
 expect(points(p,1)).toBe(2)
 expect(activate(p,1)).toBe(false)
 expect(storePlant(s,4)).toBe(true)
 const t=copy(s)!
 expect(plant(t,9,0,true)).toBe(true)
 const q=t.beds[9]!
 q.stored=4
 gatherAll(t)
 expect(points(q,1)).toBe(6)
 expect(rank(q,1)).toBe(1)
 expect(q.care?.wing).toBe(-1)
 expect(irrigate(t,9,15)).toBe(true)
 q.stored=3
 gather(t,9)
 expect(points(q,1)).toBe(6)
 expect(copy(t)).toEqual(t)
})
it('keeps one free active bonus, uses harvest tier on the next harvest, and caps experience at 30',()=>{
 const s=sample(),p=s.beds[4]!
 s.net.best[13]=3
 for(const xp of [9,18,27,30]){
  dose(s,3,13)
  expect(points(p,1)).toBe(xp)
  expect(rank(p,1)).toBe(xp===9?1:xp===30?3:2)
 }
 expect(infuse(s,4,0,0)).toBe(false)
 dose(s,1)
 p.stored=2
 expect(yieldAt(s,4)).toBe(8)
 expect(activate(p,2)).toBe(true)
 expect(activate(p,3)).toBe(false)
 expect(yieldAt(s,4)).toBe(2)
 expect(activate(p,1)).toBe(true)
 expect(yieldAt(s,4)).toBe(8)
 expect(copy(s)).toEqual(s)
})
it('attracts matching elemental visitors on the current meadow, bounded by cage capacity',()=>{
 const s=sample()
 dose(s,1)
 expect(aim(s,0,1)).toBe(true)
 expect(flight(s,0).count).toBe(2)
 s.beds[5]=structuredClone(s.beds[4])
 expect(flight(s,0).count).toBe(2)
 s.clock=s.cages[0].next
 capture(s,0)
 expect(s.cages[0].catches).toEqual([1,1])
 s.clock=s.cages[0].next
 capture(s,0)
 expect(s.cages[0].catches).toEqual([1,1,1])
 expect(swap(s,4,6)).toBe(true)
 expect(aim(s,1,1)).toBe(true)
 expect(flight(s,1).count).toBe(2)
 expect(aim(s,1,0)).toBe(true)
 expect(flight(s,1).count).toBe(1)
})
it('freezes charge and XP for a departed party even after new growth and switching',()=>{
 const s=sample(),p=s.beds[4]!,base=profile(p).charge
 dose(s,4)
 expect(profile(p).charge).toBe(base+3)
 expect(assign(s,[4,5,6])).toBe(true)
 expect(depart(s)).toBe(true)
 const party=structuredClone(s.journey.run)!
 dose(s,3)
 expect(activate(p,1)).toBe(true)
 expect(profile(p).charge).toBe(base)
 expect(s.journey.run).toEqual(party)
 expect(copy(s)).toEqual(s)
 s.journey.run!.crew[0].care!.used[4]++
 expect(copy(s)).toBeNull()
})
it('rejects corrupt mixtures, growth without spending and impossible catch bonuses',()=>{
 const s=sample()
 infuse(s,4,15,13)
 for(const fix of [{active:2},{xp:[31,0,0]},{xp:[0,1,0]},{wing:17},{rate:3},{rate:1},{used:[]},{bogus:true}]){
  const t=structuredClone(s)
  Object.assign(t.beds[4]!.care!,fix)
  expect(copy(t)).toBeNull()
 }
 expect(copy({...s,watered:0})).toBeNull()
 s.bottles[15]++
 expect(copy(s)).toBeNull()
})
