import {it,expect} from 'vitest'
import {advise} from "../src/modules/garden/magic/trial/advice"
import {advance,burst,foes,initial,moves,replay,stats,turnLimit,type Battle} from '../src/modules/garden/magic/trial/battle'
import {freshSeals,recordSeal} from '../src/modules/garden/magic/trial/seals'
import {start,type Grove} from '../src/modules/garden/magic/state'
import {grades,irrigate,recipes,research} from '../src/modules/garden/magic/lab'
import {restore} from '../src/modules/garden/magic/save'
const copy=(s:Grove)=>restore(JSON.stringify(s))
const hits=[0,0,0,0]
function stocked(){
 const s=start(1800001000000)
 s.brews.fill(20)
 s.bottles[0]=s.bottles[3]=1
 return s
}
it('retains the two thresholds for combat benefits, independently of the age of a stored flask',()=>{
 const s=start(1)
 for(const [count,kinds,level] of [[180,8,2],[179,9,2],[180,9,3],[420,10,3],[420,11,4]]){
  s.brews.fill(0);s.brews.fill(1,0,kinds);s.brews[0]=count-kinds+1
  expect(research(s).level).toBe(level)
 }
 expect(grades.map(g=>g.power)).toEqual([-20,-10,-3,5,12])
 const base=stats(null)
 for(const [id] of recipes.entries()){
  for(const [grade] of grades.entries()){
   const current=stats({id,grade})
   const keys=Object.keys(base) as (keyof typeof base)[]
   const changed=keys.filter(k=>base[k]!==current[k])
   expect(changed).toHaveLength(1)
   expect(current[changed[0]]>base[changed[0]]).toBe(grade>=3)
  }
 }
})
it('offers a winning route against each foe for every recipe at every grade',()=>{
 for(const [foe] of foes.entries())for(const [id] of recipes.entries())for(const [grade] of grades.entries()){
  const attr=stats({id,grade})
  function canWin(b:Battle):boolean{
   if(b.result!=='fight')return b.result==='won'
   return moves.some((_,i)=>canWin(advance(foe,attr,b,i)!.next))
  }
  expect(canWin(initial(foe,attr)),[foe,id,grade].join('/')).toBe(true)
 }
})
it('makes tactics matter and computes counterfactuals from the original actions only',()=>{
 const actions=Array(turnLimit).fill(0)
 const without=replay(3,null,actions)
 expect(without.b.result).toBe('lost')
 expect(without.log.length).toBeLessThan(turnLimit)
 expect(advance(3,without.s,without.b,0)).toBeNull()
 expect(replay(3,null,actions)).toEqual(without)
 expect(replay(3,null,[0,1,0,1,0,0,0]).b.result).toBe('won')
 const weak=replay(0,{id:7,grade:0},hits)
 const strong=replay(0,{id:7,grade:4},hits)
 expect(weak.b.result).toBe('fight')
 expect(strong.b.result).toBe('won')
 expect(replay(0,null,Array(8).fill(2)).b.result).toBe('timeout')
})
it('telegraphs energy drain, charges a piercing burst and heals only up to maximum HP',()=>{
 const s=stats(null),b=initial(1,s)
 const hit=advance(1,s,b,0)!
 const guard=advance(1,s,b,1)!
 expect(hit.drained).toBe(26)
 expect(guard.hurt).toBe(0)
 expect(guard.drained).toBe(0)
 expect(guard.next.energy).toBe(36)
 const heal=advance(0,s,{...b,turn:1,energy:80},2)!
 expect(heal.healed).toBe(0)
 expect(heal.storm).toBe(true)
 expect(heal.hit).toBe(burst)
 expect(heal.next.energy).toBe(0)
 const kill=advance(2,s,{...b,enemy:1,turn:1},0)!
 expect(kill.regen).toBe(0)
 expect(kill.hurt).toBe(0)
 expect(kill.next.result).toBe('won')
 expect(advance(0,s,b,-1)).toBeNull()
 expect(advance(0,s,b,2.2)).toBeNull()
})
it('records only real victories without changing flasks, brewing, crops or mastery',()=>{
 const s=stocked(),before=structuredClone(s)
 const weak={id:0,grade:0},strong={id:0,grade:3}
 expect(recordSeal(s,0,weak,[0])).toBe(false)
 expect(recordSeal(s,0,weak,[...hits,0])).toBe(false)
 expect(recordSeal(s,0,{id:0,grade:1},hits)).toBe(false)
 expect(recordSeal(s,0,{id:0,grade:5},hits)).toBe(false)
 expect(recordSeal(s,0,weak,hits)).toBe(true)
 expect(recordSeal(s,0,weak,hits)).toBe(false)
 expect(recordSeal(s,0,strong,hits)).toBe(true)
 expect(s).toEqual({...before,seals:[0,3,-1,-1,-1,-1,-1,-1,-1,-1]})
 expect(copy(s)).toEqual(s)
 expect(irrigate(s,4,0)).toBe(true)
 expect(copy(s)).toEqual(s)
})
it('imports the version 8 schema without awards, rejects invalid provenance and future fields',()=>{
 const s=start(1)
 const {seals,journey,net,sky,experiments,...previous}=s
 const base={...previous,wings:s.wings.slice(0,21),caught:s.caught.slice(0,21)}
 expect(restore(JSON.stringify({...base,version:8}))).toEqual(s)
 expect(restore(JSON.stringify({...s,version:8}))).toBeNull()
 for(const field of [[-1],null,Array(8).fill(0),Array(8).fill(5.5)]){
  expect(restore(JSON.stringify({...base,version:9,seals:field}))).toBeNull()
 }
 s.brews[0]=1
 s.seals[0]=1
 expect(copy(s)).toBeNull()
 s.seals=freshSeals()
 s.seals[1]=0
 expect(copy(s)).toBeNull()
})
it('suggests legal moves only on demand and identifies a dead end',()=>{
 const sample={id:8,grade:0},s=stats(sample)
 for(const [foe] of foes.entries()){
  let b=initial(foe,s)
  while(b.result==='fight'){
   const saved={...b}
   const pick=advise(foe,sample,b)!
   expect(b).toEqual(saved)
   expect(pick.turn).toBeLessThanOrEqual(turnLimit)
   b=advance(foe,s,b,pick.first)!.next
  }
  expect(b.result).toBe('won')
  expect(advise(foe,sample,b)).toBeUndefined()
 }
 expect(advise(3,sample,{...initial(3,s),turn:7})).toBeUndefined()
})
it('allows all eight first wins and preserves the record after flask use',()=>{
 const s=stocked()
 for(const [foe] of foes.entries())for(const grade of [0,3]){
  const sample={id:0,grade},actions:number[]=[]
  const statsNow=stats(sample)
  let b=initial(foe,statsNow)
  while(b.result==='fight'){
   const pick=advise(foe,sample,b)!
   actions.push(pick.first)
   b=advance(foe,statsNow,b,pick.first)!.next
  }
  expect(recordSeal(s,foe,sample,actions)).toBe(true)
 }
 expect(s.seals).toEqual([0,3,0,3,0,3,0,3,-1,-1])
 expect(irrigate(s,4,0)).toBe(true)
 expect(irrigate(s,5,3)).toBe(true)
 expect(copy(s)).toEqual(s)
})
