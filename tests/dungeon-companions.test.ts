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
 expect(ultimate(s).map(x=>x.enemy)).toEqual([84,72,60])
 expect(cast(cast(s)).enemy).toBe(60)
 const boss={...begin(9,'tiger'),add:24,summoned:true,charge:9}
 expect(cast(switchTarget(boss))).toMatchObject({enemy:132,add:0,charge:0})
 expect(cast({...boss,enemy:10})).toMatchObject({enemy:0,add:24,targetAdd:true})
})
it('stasis freezes both enemies but not the floor deadline',()=>{
 const s=cast({...begin(9,'cel'),charge:9,add:24,elapsed:3500,addTime:5200})
 expect(tick(s,4000)).toMatchObject({freeze:0,hp:100,elapsed:3500,addTime:5200})
 expect(tick(s,4500).hp).toBe(88)
 expect(tick(tick(s,1400),3100)).toEqual(tick(s,4500))
 expect(tick(cast({...begin(8,'cel'),charge:9}),3000).remaining).toBe(57000)
 expect(advance({...s,round:7,enemy:0,add:0}).freeze).toBe(0)
})
it('banks whole casts and keeps the remainder after consecutive uses',()=>{
 const s=resolveWave({...begin(6,'tiger'),charge:17},wave(4))
 expect(s.charge).toBe(20)
 const once=cast(s)
 expect(once).toMatchObject({charge:11,enemy:60})
 const twice=cast(once)
 expect(twice).toMatchObject({charge:2,enemy:24})
 expect(cast(twice)).toBe(twice)
 expect(advance({...twice,enemy:0,charge:29}).charge).toBe(29)
})
it('extends remaining stasis and refunds each cast exactly once',()=>{
 const s={...begin(6,'cel'),charge:18,perks:{refund:2}}
 const next=cast(tick(cast(s),1000))
 expect(next).toMatchObject({charge:4,freeze:7000,enemy:48})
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
