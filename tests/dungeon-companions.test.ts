import {it,expect} from 'vitest'
import {begin,advance,draft,choose,cast,ultimate,resolveWave,tick,switchTarget} from '../src/modules/dungeon/battle'
import {demoRoster} from '../src/modules/dungeon/companions'
import {pool} from '../src/core/cast'
const wave=(kind:number)=>({before:[0,1,2].map(id=>({id,kind})),removed:[0,1,2]})
it('only playable SSRs and stable selection through ten floors',()=>{
 for(const id of demoRoster){
  expect(pool[id].rank).toBe('SSR')
  let s=begin(0,id)
  for(let i=1;i<10;i++){
   s={...s,enemy:0,add:0}
   if(draft(s).length)s=choose(s,draft(s)[0].id)
   s=advance(s)
   expect([s.hero,s.round]).toEqual([id,i])
  }
 }
})
it('Raina swords and Celestia crystal bonus',()=>{
 expect(resolveWave(begin(6,'tiger'),wave(0)).enemy).toBe(81)
 expect(resolveWave(begin(6,'cel'),wave(0)).enemy).toBe(84)
 expect(resolveWave(begin(6,'tiger'),wave(4)).charge).toBe(3)
 expect(resolveWave(begin(6,'cel'),wave(4)).charge).toBe(4)
})
it('three separate hits, no double spending and no transfer to another target',()=>{
 const s={...begin(6,'tiger'),charge:9}
 expect(ultimate(s).map(x=>x.enemy)).toEqual([80,64,48])
 expect(cast(cast(s)).enemy).toBe(48)
 const boss={...begin(9,'tiger'),add:24,summoned:true,charge:9}
 expect(cast(switchTarget(boss))).toMatchObject({enemy:boss.enemy,add:0,charge:0})
 expect(cast({...boss,enemy:10})).toMatchObject({enemy:0,add:24,targetAdd:true})
})
it('stasis freezes both enemies but not the floor deadline',()=>{
 const s=cast({...begin(9,'cel'),charge:9,add:24,elapsed:3500,addTime:5200})
 expect(tick(s,2500)).toMatchObject({freeze:0,hp:100,elapsed:3500,addTime:5200})
 expect(tick(s,3000).hp).toBe(88)
 expect(tick(tick(s,1400),1600)).toEqual(tick(s,3000))
 expect(tick(cast({...begin(8,'cel'),charge:9}),3000).remaining).toBe(57000)
 expect(advance({...s,round:7,enemy:0,add:0}).freeze).toBe(0)
})
it('banks whole casts and keeps the remainder after consecutive uses',()=>{
 const s=resolveWave({...begin(6,'tiger'),charge:17},wave(4))
 expect(s.charge).toBe(20)
 const once=cast(s)
 expect(once).toMatchObject({charge:11,enemy:48})
 const twice=cast(once)
 expect(twice).toMatchObject({charge:2,enemy:0})
 expect(cast(twice)).toBe(twice)
 expect(advance({...twice,enemy:0,charge:29}).charge).toBe(29)
})
it('extends remaining stasis and refunds each cast exactly once',()=>{
 const s={...begin(6,'cel'),charge:18,perks:{refund:2}}
 const next=cast(tick(cast(s),1000))
 expect(next).toMatchObject({charge:4,freeze:4000,enemy:48})
})
it('solo keeps base damage and cannot gain charge, cast or draft magic-only effects',()=>{
 const s=begin(6,'solo')
 expect(resolveWave(s,wave(0)).enemy).toBe(84)
 expect(resolveWave(s,wave(4)).charge).toBe(0)
 expect(ultimate({...s,charge:9})).toEqual([])
 for(let seed=43;seed<80;seed++)for(const floor of [5,10,15]){
  const cards=draft({...begin(floor-1,'solo',seed),enemy:0,add:0})
  expect(cards).toHaveLength(3)
  for(const card of cards)expect(card.condition+card.unit).not.toMatch(/заряд|ульт/i)
 }
})
it('claws spend the first strike on the shell and keep hitting the queen after summon',()=>{
 const guard={...begin(24,'tiger'),charge:9}
 expect(ultimate(guard).map(s=>[s.ward,s.enemy])).toEqual([[0,guard.enemy],[0,guard.enemy-16],[0,guard.enemy-32]])
 const queen={...begin(29,'tiger'),enemy:110,charge:9}
 expect(ultimate(queen).map(s=>[s.enemy,s.add])).toEqual([[94,24],[78,24],[62,24]])
})
it('stasis preserves time already banked in an older run and cannot delay floor 29',()=>{
 const f=cast({...begin(28,'cel'),freeze:4000,charge:9,remaining:3000})
 expect(f.freeze).toBe(6500)
 expect(tick(f,3000)).toMatchObject({remaining:0,hp:0,freeze:3500})
})
