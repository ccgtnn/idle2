import {expect,it} from 'vitest'
import {advance,begin,choose,draft,resolveWave,room,startMove,tick,visit} from '../src/modules/dungeon/battle'
import {tradeAt} from '../src/modules/dungeon/perks'
const wave=(kind:number)=>({before:[0,1,2].map(id=>({kind,id})),removed:[0,1,2]})
it('pairs the reserve with a rare, and keeps both upgrades and legends available',()=>{
 for(let seed=0;seed<60;seed++){
  const win={...begin(4,'cel',seed),enemy:0}
  const first=draft(win)
  expect(first.some(p=>p.rarity==='rare')).toBe(true)
  expect(first.some(p=>p.id==='reserve')).toBe(true)
  const s=choose(win,'reserve')
  for(const round of [9,14]){
   const picks=draft({...s,round})
   expect(picks[0].id).toBe('reserve')
   expect(picks.some(p=>p.rarity==='legend')).toBe(true)
   expect(new Set(picks.map(p=>p.id)).size).toBe(3)
  }
 }
})
it('pairs time extension with healing on every third move only once',()=>{
 const s=startMove({...begin(6),streak:2,perks:{tempo:2,rhythm:1},hp:40})
 expect(tick(s,3999).streakMs).toBe(1)
 const next=resolveWave(s,wave(1))
 expect(next.hp).toBe(46)
 expect(resolveWave(next,wave(1),2).hp).toBe(46)
 expect(resolveWave(startMove(next),wave(1)).hp).toBe(46)
})
it('combines healing charge with overflow damage and respects the upgraded cap',()=>{
 const s={...begin(6),perks:{pulse:3,surge:2,reserve:1,steel:2},charge:53}
 expect(resolveWave(s,wave(2))).toMatchObject({charge:54,enemy:90})
 expect(resolveWave(s,wave(5)).armor).toBe(6)
 expect(advance({...s,enemy:0,perks:{...s.perks,aegis:2}}).armor).toBe(25)
})
it('two different traders per route, cannot double buy, overspend or exceed III',()=>{
 for(const seed of [42,43,44]){
  const s={...begin(11,'cel',seed),enemy:0,gold:0,ore:0,hp:80}
  expect(room(s)).not.toBe(room({...s,round:17}))
  const t=tradeAt(room(s))!
  expect(visit(s,0)).toBe(s)
  expect(advance(s)).toBe(s)
  expect(visit(s,1).hp).toBe(92)
  const rich={...s,[t.currency]:t.price,perks:{[t.id]:2}}
  const bought=visit(rich,0)
  expect(bought[t.currency]).toBe(0)
  expect(visit(bought,0)).toBe(bought)
  expect(advance(bought).perks[t.id]).toBe(3)
  const max={...rich,perks:bought.perks}
  expect(visit(max,0)).toBe(max)
 }
})
