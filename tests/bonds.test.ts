import {it,expect} from 'vitest'
import {start,read,act,scenario,type Story} from '../src/modules/bonds'
import {lines,type Line} from '../src/modules/bonds/personality'
import {stages} from '../src/modules/bonds/progress'
import {promise} from '../src/modules/bonds/memory'
it('distinguishes an absent promise, a kept promise and a broken one',()=>{
 const [none,kept,broken]=(['Без обещания','Сдержано','Нарушено'] as const).map(k=>scenario('cel','Дружба',k))
 expect([none,kept,broken].map(s=>promise(s.memory))).toEqual(['none','kept','broken'])
 expect([none,kept,broken].map(s=>read(s).scores[1])).toEqual([48,60,36])
 expect(new Set([none,kept,broken].map(s=>read(s).text)).size).toBe(3)
 expect(()=>act(kept,'arrive')).toThrow()
 expect(read(act(broken,'sorry')).scores[1]).toBe(41)
 expect(read(act(act(broken,'sorry'),'visit')).text).not.toBe(read(act(act(broken,'dismiss'),'visit')).text)
})
it('allows concurrent confessions without crossing pair memories',()=>{
 const stories=(Object.keys(lines) as Line[]).map(k=>scenario(k,'Влюблённость','Сдержано'))
 const endings=stories.map(s=>act(act(act(s,'listen'),'visit'),'confess'))
 expect(endings.map(s=>read(s).stage)).toEqual(['Любовь','Любовь','Любовь'])
 expect(stories.every(s=>s.memory.length===2)).toBe(true)
})
it('every route terminates and replays from the same choices',()=>{
 function visit(s:Story):number{
  const v=read(s)
  expect(v.scores.every(x=>x>=0&&x<=100)).toBe(true)
  if(!v.choices.length){
   expect(s.memory).toHaveLength(5)
   expect(s.memory.reduce(act,start(s.line,s.base))).toEqual(s)
   return 1
  }
  return v.choices.reduce((sum,m)=>sum+visit(act(s,m)),0)
 }
 for(const line of Object.keys(lines) as Line[])for(const base of stages)expect(visit(start(line,base))).toBeGreaterThanOrEqual(8)
})
