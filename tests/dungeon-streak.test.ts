import {it,expect} from 'vitest'
import {factor,startMove,begin,advance,tick,resolveWave,cast} from '../src/modules/dungeon/battle'
const wave={before:[0,1,2,3,4,5].map(kind=>({kind,id:kind})),removed:[0,1,2,3,4,5]}
it('grows once per move, caps at three and resets on entry',()=>{
 let s=begin(2)
 for(const x of [1,1.2,1.4,1.6,1.8,2,2.25,2.5,2.75,3,3]){
  s=startMove(s)
  expect(factor(s.streak)).toBe(x)
 }
 expect(advance({...s,enemy:0})).toMatchObject({streak:0,streakMs:0})
})
it('expires at 3000 ms of playable time',()=>{
 const s=tick(startMove(begin()),2999)
 expect(tick(s,400,true)).toMatchObject({streak:1,streakMs:1,elapsed:3399})
 expect(tick(s,1)).toMatchObject({streak:0,streakMs:0})
 expect(startMove(s)).toMatchObject({streak:2,streakMs:3000})
})
it('only scales base sword, gold and ore across cascade waves',()=>{
 const s={...begin(6,'tiger'),hp:70,streak:10,streakMs:3000}
 const next=resolveWave(resolveWave(s,wave),wave,2)
 expect(next).toMatchObject({enemy:66,gold:18,ore:18,armor:4,hp:72,charge:2,streak:10})
 expect(cast({...next,charge:9}).enemy).toBe(18)
})

import {interval,multiplier} from '../src/modules/dungeon/series'
import {initial,enter,encode,decode} from '../src/modules/dungeon/progress'
it('drops one visible step even after a long streak and carries fractional frame time',()=>{
 const s=startMove({...begin(),streak:19})
 const a=tick(s,3000)
 expect(multiplier(a)).toBe(2.75)
 expect(interval(a)).toBe(1500)
 expect(tick(a,1500.5)).toEqual(tick(s,4500.5))
 expect(tick(s,4500.5)).toMatchObject({level:8,streakMs:1499.5})
 expect(tick(a,500,true).streakMs).toBe(1500)
 expect(tick(s,16500)).toMatchObject({streak:0,level:0,streakMs:0})
})
it('restores a single step and full tempo without retriggering rhythm',()=>{
 const a=startMove({...begin(6),hp:40,streak:2,perks:{tempo:2,rhythm:1}})
 const b=tick(a,4000)
 expect(multiplier(b)).toBe(1.2)
 const c=startMove(b)
 expect(c).toMatchObject({level:3,streak:4,streakMs:4000,fading:false})
 expect(resolveWave(c,{before:[{kind:1,id:1}],removed:[0]}).hp).toBe(b.hp)
})
it('loads old streaks, resumes decay and rejects invalid steps',()=>{
 const p=enter(initial(0),0,'solo',1,0)
 const run=p.run!
 run.fight={...run.fight,streak:10,streakMs:1}
 const old=decode(encode(p)).run!.fight
 expect(multiplier(old)).toBe(3)
 run.fight=tick(old,501)
 expect(decode(encode(p)).run!.fight).toMatchObject({level:9,streakMs:1000,fading:true})
 run.fight.level=11
 expect(()=>decode(encode(p))).toThrow()
})
