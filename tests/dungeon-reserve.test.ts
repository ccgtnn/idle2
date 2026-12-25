import {it,expect} from 'vitest'
import {begin,capacity,cast,resolveWave,tick,advance,choose,draft,visit} from '../src/modules/dungeon/battle'
const crystals={before:[0,1,2].map(id=>({kind:4,id})),removed:[0,1,2]}
it('caps the whole pool, including boosted crystals, cascade bonuses, blocks and refunds',()=>{
 const s={...begin(12,'cel'),charge:44,armor:30,perks:{w44:3,block:3,refund:3}}
 const full=resolveWave(s,crystals,2)
 expect(full.charge).toBe(45)
 expect(resolveWave(full,crystals,3).charge).toBe(45)
 expect(tick(s,5000).charge).toBe(45)
 expect(cast(full).charge).toBe(40)
 expect(cast({...full,perks:{}}).charge).toBe(36)
})
it('can reach all three ranks in a normal run, with no free casts on upgrade',()=>{
 for(const seed of [1,43,123]){
  let perks={}
  for(const [rank,round] of [4,9,14].entries()){
   const win={...begin(round,'tiger',seed),enemy:0,perks,charge:round===4?0:45}
   const list=draft(win)
   expect(new Set(list.map(p=>p.id)).size).toBe(3)
   expect(list.some(p=>p.id==='reserve')).toBe(true)
   const next=advance(choose(win,'reserve'))
   expect(next.charge).toBe(win.charge)
   expect(capacity(next)).toBe(6+rank)
   expect(resolveWave({...next,charge:9*(6+rank)-1},crystals).charge).toBe(9*(6+rank))
   perks=next.perks
  }
  expect(capacity(begin())).toBe(5)
 }
})
it('limits the spring and preserves the heal choice when already full',()=>{
 const full={...begin(10,'cel',42),hp:55,enemy:0,charge:45}
 expect(visit(full,1)).toBe(full)
 expect(visit(full,0).hp).toBe(80)
 expect(visit({...full,charge:43},1).charge).toBe(45)
 expect(visit({...full,perks:{reserve:1}},1).charge).toBe(54)
})
