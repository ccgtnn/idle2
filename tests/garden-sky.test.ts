import {it,expect} from 'vitest'
import {start} from '../src/modules/garden/magic/state'
import {evolve,tick,storePlant} from '../src/modules/garden/magic/grove'
import {brew,cancel} from '../src/modules/garden/magic/lab'
import {restore} from '../src/modules/garden/magic/save'
import {limit} from '../src/modules/garden/magic/catalog'
import {forecastSky,period,duration,skies} from '../src/modules/garden/magic/sky/catalog'
import {catchSky,reward} from '../src/modules/garden/magic/sky/rules'
const copy=(o:unknown)=>restore(JSON.stringify(o))
function ready(turn=0,active=0){
 const s=start(turn*period)
 evolve(s,4,1)
 s.materials.fill(12)
 if(active){
  s.watered=9
  s.brews.fill(9)
  s.beds[4]!.care={active,xp:[30,30,30],used:[3,3,0,0,3,0,0,0,0,0,0],rate:0,wing:-1}
 }
 return s
}
it('counts time exactly at the active boundary, no offline accumulation or stale claims',()=>{
 const s=ready()
 expect(forecastSky(duration-1,-1).available).toBe(true)
 tick(s,duration)
 expect(catchSky(s,4,0)).toBe(false)
 tick(s,period*777)
 expect(catchSky(s,4,0)).toBe(false)
 expect(s.sky.haul).toEqual([0,0,0])
 expect(catchSky(s,4,777)).toBe(true)
 tick(s,0)
 expect(catchSky(s,4,777)).toBe(false)
 expect(s.sky.haul).toEqual([1,0,0])
})
it('never pays twice across meadows, storage or restore, full cages keep their contents',()=>{
 const s=ready()
 evolve(s,6,7)
 tick(s,62000)
 const before=structuredClone(s.cages)
 expect(catchSky(s,5,0)).toBe(false)
 expect(catchSky(s,4,0)).toBe(true)
 expect(s.cages).toEqual(before)
 storePlant(s,4)
 const t=copy(s)!
 expect(catchSky(t,6,0)).toBe(false)
 expect(t.wings[21]).toBe(1)
})
it('turns harvest skill into resources and does not waste the window on overflow',()=>{
 const s=ready(0,1)
 expect(reward(s,4)?.materials).toBe(9)
 s.materials[0]=limit-8
 expect(catchSky(s,4,0)).toBe(false)
 expect(s.sky.last).toBe(-1)
 s.materials[0]--
 expect(catchSky(s,4,0)).toBe(true)
 expect(s.materials[0]).toBe(limit)
 expect(copy(s)).toEqual(s)
})
it('only a matching active lure awards more wings, reserving an order and cancelling refunds exactly once',()=>{
 const s=ready(1,2)
 expect(catchSky(s,4,1)).toBe(true)
 expect(s.wings[22]).toBe(4)
 expect(brew(s,6,22)).toBe(true)
 const before=structuredClone(s)
 expect(brew(s,10,22)).toBe(true)
 const t=copy(s)!
 const order=t.queue[0]
 expect(cancel(t,order)).toBe(true)
 expect(cancel(t,order)).toBe(false)
 expect(t).toEqual(before)
 expect(reward(ready(1,1),4)?.wings).toBe(1)
})
it('accelerates just the current job, respecting its quality and the rest of the queue',()=>{
 const s=ready(2,3)
 s.wings[0]=2
 brew(s,0);brew(s,0)
 const grade=s.job!.grade
 expect(catchSky(s,4,2)).toBe(true)
 expect(s.bottles[grade]).toBe(1)
 expect(s.job!.ready).toBe(s.clock+12000)
 expect(s.brews[0]).toBe(10)
 expect(copy(s)).toEqual(s)
})
it('supports every advertised double brew with ordinary ingredient costs',()=>{
 for(const [k,v] of skies.entries())for(const id of v.recipes){
  const s=ready(k)
  expect(catchSky(s,4,k)).toBe(true)
  expect(brew(s,id,v.id)).toBe(true)
  expect(copy(s)).toEqual(s)
  tick(s,s.job!.ready)
  expect(s.bottles[id*5]).toBe(2)
  expect(s.twins[id]).toBe(1)
  expect(s.brews[id]).toBe(1)
  expect(copy(s)).toEqual(s)
 }
})
it('rejects forged sky inventory, timestamps, catches in normal cages and invalid legacy extensions',()=>{
 const s=ready()
 catchSky(s,4,0)
 for(const sky of [{last:1,haul:[1,0,0]},{last:-1,haul:[1,0,0]},{last:0,haul:[2,0,0]},{last:0,haul:[0,0,0]}])
  expect(copy({...s,sky})).toBeNull()
 const c=structuredClone(s)
 c.cages[0].catches.push(21)
 expect(copy(c)).toBeNull()
 expect(copy({...s,version:14})).toBeNull()
 s.wings[21]++
 expect(copy(s)).toBeNull()
})
