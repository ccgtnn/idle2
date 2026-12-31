import {withSky} from './mobile/garden/sky-migration.mjs'
import {it,expect} from 'vitest'
import old from './mobile/garden/garden-v120.json'
import {start,type Grove} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {startNet,cast,closeNet} from '../src/modules/garden/magic/net/rules'
import {count,pattern,point,location,grade,newNet,price,hits,total,type Session} from '../src/modules/garden/magic/net/flight'
import {capture,flight,emptyCage,aim} from '../src/modules/garden/magic/traps'
import {storePlant} from '../src/modules/garden/magic/grove'
import {limit} from '../src/modules/garden/magic/catalog'
const copy=(s:unknown)=>restore(JSON.stringify(s))
function timing(r:Session,offset=0){
 const f=pattern(r.wing,r.bait,r.marks.length)
 return (f.reverse?1-f.target-offset:f.target+offset)*f.duration
}
function hit(s:Grove){
 const r=s.net.run!
 expect(cast(s,r,r.marks.length,timing(r))).toBe(true)
}
it('migrates the standalone garden with a live expedition, learned powers and two full cages',()=>{
 const s=copy(old)!
 expect(s).toEqual({...old,...withSky(old),net:newNet()})
 expect(copy({...old,net:newNet()})).toBeNull()
 expect(startNet(s,0,13,1)).toBe(true)
 hit(s)
 expect(copy(s)).toEqual(s)
 expect(s.journey).toEqual(old.journey)
 expect(s.cages).toEqual(old.cages)
})
it('offers a visible centre and a second pass in every flight for all 17 targets',()=>{
 expect(count).toBe(17)
 for(let wing=0;wing<count;wing++)for(const bait of [0,1])for(let j=0;j<3;j++){
  const f=pattern(wing,bait,j)
  const t=(f.reverse?1-f.target:f.target)*f.duration
  const v=point(f,f.target)
  expect(v.y-f.radius).toBeGreaterThan(0)
  expect(v.y+f.radius).toBeLessThan(224)
  expect(location(f,t).x).toBeCloseTo(v.x)
  expect(grade(f,t)).toBe(2)
  expect(grade(f,2*f.duration-t)).toBe(2)
  expect(grade(f,0)).toBe(0)
  expect(grade(f,f.duration)).toBe(0)
  expect(price(wing,bait).item).toBeGreaterThanOrEqual(0)
 }
})
it('rejects a missing species, unaffordable bait, invalid bank or legendary visitor without charging',()=>{
 const s=start(1000)
 for(const [side,id,bait] of [[0,13,0],[1,19,1],[-1,0,0],[0,0,1],[0,0,2],[1,0,.5],[0,NaN,0]]){
  expect(startNet(s,side,id,bait)).toBe(false)
 }
 expect(s).toEqual(start(1000))
})
it('consumes one bait for three attempts, rejects stale and repeated clicks, and never pays twice',()=>{
 const s=start(1)
 const materials=s.materials.slice()
 expect(startNet(s,0,0,0)).toBe(true)
 expect(startNet(s,0,0,0)).toBe(false)
 const r=s.net.run!
 expect(cast(s,r,0,NaN)).toBe(false)
 expect(cast(s,r,0,-1)).toBe(false)
 expect(cast(s,r,0,0)).toBe(true)
 expect(cast(s,r,0,0)).toBe(false)
 expect(cast(s,{...r},1,timing(r))).toBe(false)
 hit(s);hit(s)
 expect(cast(s,r,3,1)).toBe(false)
 expect(hits(r)).toBe(2)
 expect(s.wings[0]).toBe(2)
 expect(total(r)).toBe(2)
 expect(s.net.best[0]).toBe(2)
 expect(copy(s)).toEqual(s)
 expect(closeNet(s,r)).toBe(true)
 expect(closeNet(s,r)).toBe(false)
 materials[3]--
 expect(s.materials).toEqual(materials)
 expect(s.wings[0]).toBe(2)
})
it('awards two in the centre only with fragrant bait and keeps the best series',()=>{
 const s=copy(old)!
 const before=s.wings[13]
 startNet(s,0,13,1)
 const r=s.net.run!
 const f=pattern(13,1,0)
 const t=Array.from({length:f.duration},(_,k)=>k).find(ms=>grade(f,ms)===1)!
 expect(cast(s,r,0,t)).toBe(true)
 hit(s);hit(s)
 expect(s.wings[13]).toBe(before+5)
 expect(r.marks).toEqual([1,2,2])
 closeNet(s,r)
 startNet(s,0,13,1)
 hit(s)
 expect(s.net.best[13]).toBe(3)
 expect(copy(s)).toEqual(s)
})
it('does not reset scheduled arrivals and shortens future flights on both banks once',()=>{
 const s=start(1000)
 const before=structuredClone(s.cages)
 startNet(s,0,0,0)
 hit(s);hit(s);hit(s)
 expect(s.cages).toEqual(before)
 expect(flight(s,0).delay).toBe(12800)
 expect(flight(s,1).delay).toBe(12800)
 s.clock=17000
 capture(s,0)
 expect(s.cages[0].next).toBe(29800)
 expect(s.cages[0].catches).toEqual([0])
 expect(copy(s)).toEqual(s)
})
it('leaves the bait and accrued catch intact if a plant is moved or a cage is emptied',()=>{
 const s=copy(old)!
 startNet(s,0,13,1)
 hit(s)
 emptyCage(s,0)
 aim(s,0,13)
 storePlant(s,4)
 const reloaded=copy(s)!
 expect(reloaded.cages[0].target).toBe(-1)
 hit(reloaded);hit(reloaded)
 expect(reloaded.net.best[13]).toBe(3)
 expect(copy(reloaded)).toEqual(reloaded)
})
it('does not lose attempts on overflow or duplicate a prior payment',()=>{
 const s=copy(old)!
 s.wings[13]=limit
 expect(startNet(s,0,13,1)).toBe(false)
 s.wings[13]--
 startNet(s,0,13,1)
 const r=s.net.run!
 expect(cast(s,r,0,timing(r))).toBe(false)
 expect(r.marks).toEqual([])
 s.wings[13]--
 hit(s)
 expect(s.wings[13]).toBe(limit)
 expect(copy(s)).toEqual(s)
})
it('rejects malformed sessions, impossible records, incompatible future and older fields',()=>{
 const s=start(500)
 startNet(s,1,0,0)
 const corrupt=(fn:(s:Grove)=>void)=>{
  const x=structuredClone(s)
  fn(x)
  expect(copy(x)).toBeNull()
 }
 corrupt(x=>x.net.run!.wing=17)
 corrupt(x=>x.net.run!.bait=2)
 corrupt(x=>x.net.run!.marks=[0,0,0,0])
 corrupt(x=>x.net.run!.marks=[2])
 corrupt(x=>x.net.best[2]=3)
 corrupt(x=>x.net.best[0]=4)
 corrupt(x=>x.net.best.pop())
 corrupt(x=>x.net.run!.side=2)
 expect(copy({...s,version:12})).toBeNull()
})
