import {expect,it} from 'vitest'
import {arrival,fan,point} from '../src/modules/dungeon/volley'
it('launches from each tile and lands the full salvo together',()=>{
 const sources=[{x:25,y:630},{x:68,y:630},{x:122,y:630}]
 const shots=fan(sources,{x:79,y:218},360)
 expect(shots.map(s=>point(s,0))).toEqual(sources)
 expect(new Set(shots.map(s=>point(s,200).x)).size).toBe(3)
 for(const s of shots){
  expect(point(s,arrival)).toEqual(s.end)
  expect(point(s,arrival+100)).toEqual(s.end)
  expect(Math.abs(s.end.x-79)).toBeLessThanOrEqual(10)
 }
})
it('keeps individual projectiles finite and large chains bounded',()=>{
 for(const n of [1,49]){
  const paths=fan(Array.from({length:n},()=>({x:5,y:310})),{x:20,y:230},320)
  for(const path of paths){
   expect(point(path,arrival-5).x).toBeGreaterThan(0)
   expect(point(path,arrival)).toEqual(path.end)
  }
 }
})
