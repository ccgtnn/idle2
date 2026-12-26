import {it,expect} from 'vitest'
import {catalog,groups,sheets} from '../bestiary/catalog'
import {kinds,placement,cadence,steps} from '../bestiary/motion'
import {bugs,health,speed,loot,queenKind} from '../src/modules/defense'
import {territories,perRegion} from '../src/core/territories'
it('covers every atlas cell and all eight regional bosses',()=>{
 expect(new Set(sheets).size).toBe(4)
 expect(new Set(catalog.map(e=>e.name)).size).toBe(32)
 expect(groups.slice(1).map((_,i)=>catalog.filter(e=>e.group===i+1).length)).toEqual([20,4,8])
 expect(catalog.filter(e=>e.stage).map(e=>[e.stage,e.region])).toEqual(territories.map(([name],i)=>[(i+1)*perRegion,name]))
 for(const [i,e] of catalog.entries()){
  expect(e.i).toBe(i)
  expect(kinds[e.defaults.kind]).toBeTruthy()
  expect(e.defaults.hp).toBeGreaterThan(0)
  expect(e.defaults.color).toMatch(/^#[0-9a-f]{6}$/)
  expect(e.defaults.pace===0).toBe(e.name==='Яйцо роя')
  if(e.group===2)expect(e.defaults.gold).toBe(0)
 }
})
it('separates proposed creatures from combat base values',()=>{
 const live=catalog.filter(e=>e.live)
 expect(live.length).toBe(bugs.length)
 for(const [i,e] of live.entries()){
  if(i!==queenKind)expect(e.name).toBe(bugs[i])
  expect(e.defaults).toMatchObject({hp:health[i],pace:speed[i],gold:loot[i]})
 }
})
it('pivots at the footprint at every heading, including large bosses',()=>{
 for(const e of catalog){
  for(const size of [40,e.defaults.size,330]){
   const flat=placement(e.i,size,0)
   expect(-flat.top/size).toBeGreaterThan(.6)
   for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const pose=placement(e.i,size,angle)
    expect([pose.left,pose.top]).toEqual([flat.left,flat.top])
    if(e.group===3)expect(Math.abs(pose.tilt)).toBeLessThan(.16)
   }
  }
 }
})
it('alternates the legs more quickly without changing travel speed',()=>{
 expect(steps).toBe(16)
 for(const e of catalog){
  const cycles=cadence(e.defaults.pace,e.group===3)
  if(e.name==='Яйцо роя')expect(cycles).toBe(0)
  else expect(cycles).toBeGreaterThan(1.4)
 }
})
import {reaction} from '../bestiary/reactions'
it('replays impacts and folds feet before the shell breaks',()=>{
 expect(reaction('hit',0)?.flash).toBe(1)
 expect(reaction('hit',.04)?.kick).toBeGreaterThan(0)
 expect(reaction('hit',.42)).toBeNull()
 expect(reaction('death',.2)).toMatchObject({fold:4,burst:0})
 expect(reaction('death',.7)).toMatchObject({opacity:0,shadow:0})
 expect(reaction('death',1.32)?.opacity).toBeCloseTo(.5)
 expect(reaction('death',1.42)).toBeNull()
})
