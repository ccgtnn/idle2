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
 expect(cast({...next,charge:9}).enemy).toBe(30)
})
