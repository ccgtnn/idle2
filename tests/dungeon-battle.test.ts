import {expect,it} from 'vitest'
import {advance,begin,cast,damage,resolveWave,tick} from '../src/modules/dungeon/battle'
const match=(...kinds:number[])=>({before:kinds.map((kind,id)=>({kind,id})),removed:kinds.map((_,i)=>i)})
it('hits on deadline, independent of frame rate',()=>{
 const s=begin()
 expect(tick(s,6999).hp).toBe(100)
 expect(tick(s,7000).hp).toBe(94)
 expect(tick(s,19000)).toEqual(tick(tick(s,6999),12001))
 expect(tick(s,Infinity)).toBe(s)
})
it('uses armor first and caps recovery',()=>{
 const s=resolveWave(begin(),match(1,1,1,1))
 expect(tick(s,7000)).toMatchObject({hp:100,armor:2})
 expect(tick(s,14000)).toMatchObject({hp:96,armor:0})
 expect(resolveWave({...s,hp:99},match(2,2,2)).hp).toBe(100)
 expect(resolveWave({...s,armor:29},match(1,1,1)).armor).toBe(30)
})
it('keeps hp, charge and loot between rounds, drops shields',()=>{
 const s=resolveWave({...begin(),hp:65,armor:5,enemy:12},match(0,0,0,3,4,5))
 expect(tick(s,10000)).toBe(s)
 expect(advance(s)).toMatchObject({round:1,hp:65,armor:0,enemy:54,gold:1,charge:1,ore:1})
 expect(advance(begin()).round).toBe(0)
})
it('shows the upcoming heavy blow and stops at defeat',()=>{
 const s={...begin(),round:2}
 expect(damage(tick(s,11600))).toBe(13)
 const end=tick(s,1000000)
 expect(end.hp).toBe(0)
 expect(resolveWave(end,match(2,2,2))).toBe(end)
 expect(advance(end)).toBe(end)
 expect(advance({...begin(19),enemy:0}).round).toBe(19)
})
it('casts once per full charge',()=>{
 const s=resolveWave({...begin(6),charge:8},match(4,4,4))
 expect(cast(cast(s))).toMatchObject({charge:3,enemy:72})
 expect(cast(begin())).toEqual(begin())
})
