import {it,expect} from 'vitest'
import {lessons,practiceGarden} from '../src/modules/garden/magic/chain/practice'
import {decode,encode,evaluate,hint} from '../src/modules/garden/magic/chain/puzzles'
import {stepFor,type Step} from '../src/modules/garden/magic/chain/rules'
import {storeRecord,loadRecords} from '../src/modules/garden/magic/chain/records'
function answer(k:number){
 const s=practiceGarden(k),before=structuredClone(s)
 const steps:Step[]=[]
 for(let n=0;n<lessons[k].moves;n++){
  const result=hint(k,s,steps)!
  expect(result.undo).toBe(0)
  expect(result.step).toBeTruthy()
  steps.push(result.step)
 }
 expect(s).toEqual(before)
 return steps
}
it.each(lessons.map((l,k)=>({k,title:l.title})))('$title is solvable with legal hints and survives replay',({k})=>{
 const steps=answer(k)
 expect(evaluate(k,practiceGarden(k),steps)?.won).toBe(true)
 expect(decode(k,encode(steps))).toEqual(steps)
 expect(decode(k,encode(steps.slice(1)))).toBeNull()
 expect(decode(k,encode([...steps,steps[0]]))).toBeNull()
 expect(decode(k,encode(steps.map(()=>steps[0])))).toBeNull()
 expect(evaluate(k,practiceGarden(k),steps.slice(0,-1))?.won).toBe(false)
})
it('hint keeps every useful move and undoes the wrong catch',()=>{
 const k=1,s=practiceGarden(k),steps=answer(k).slice(0,1)
 const after=evaluate(k,s,steps)!.result
 steps.push(stepFor(after,1,0)!)
 const wrong=evaluate(k,s,steps)!
 expect(wrong.result.cages[0].catches).toEqual([0,0,12])
 expect(stepFor(wrong.result,4,0)).toBeNull()
 expect(hint(k,s,steps)).toMatchObject({undo:1,step:{i:4}})
 expect(s.cages[0].catches).toEqual([0,0])
})
it('a perfect line cannot substitute for the required resource allocation',()=>{
 const k=2,s=practiceGarden(k)
 const steps:Step[]=[]
 for(const move of answer(k))steps.push(stepFor(evaluate(k,s,steps)!.result,move.i,1)!)
 const result=evaluate(k,s,steps)!
 expect(result.score).toBe(3)
 expect(result.won).toBe(false)
 expect(decode(k,encode(steps))).toBeNull()
 expect(hint(k,s,steps)?.undo).toBe(3)
})
it('rejects malformed records and handles missing browser storage',()=>{
 for(const raw of [null,'{','null','{}','1','x'.repeat(130),'[[4,-1],[5,0],[9,0],[8,0]]','[[4,0],[5,0],[9,0],[8,0.5]]'])expect(decode(0,raw)).toBeNull()
 expect(loadRecords()).toEqual(lessons.map(()=>null))
 expect(storeRecord(0,answer(0))).toBe(false)
})
