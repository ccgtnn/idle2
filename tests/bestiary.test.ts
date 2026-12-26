import {it,expect} from 'vitest'
import {catalog,groups,sheets} from '../bestiary/catalog'
import {kinds} from '../bestiary/motion'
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
