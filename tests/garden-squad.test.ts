import {withSky} from './mobile/garden/sky-migration.mjs'
import {it,expect} from 'vitest'
import {start,seedling,type Grove} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {storePlant,plant,swap,evolve} from '../src/modules/garden/magic/grove'
import {hour,sail,hive,eye} from '../src/modules/garden/magic/secrets'
import {advise} from '../src/modules/garden/magic/trial/advice'
import {draft,assign,put,positions,squad,extra,profile} from '../src/modules/garden/magic/trial/squad'
import {advance,initial,stats,incoming,replay,thorn} from '../src/modules/garden/magic/trial/battle'
import {recordSeal} from '../src/modules/garden/magic/trial/seals'
import old from './mobile/garden/garden-v090.json'

const copy=(s:unknown)=>restore(JSON.stringify(s))
const game=()=>start(1800001000000)
const plantStats=(id:number)=>profile(seedling(id,0))
const lineup=[8,4,5]
it('applies only complete rosters, swaps roles and leaves cancelled edits unsaved',()=>{
 const s=game()
 expect(assign(s,draft(s))).toBe(true)
 const before=positions(s)
 expect(put(before,0,before[2])).toEqual([before[2],before[1],before[0]])
 for(const slots of [[4],[4,4,8],[5,8,9],[4,5,6,8],[4,5,6.5],[4,5,-1],[4,5,Infinity]]){
  expect(assign(s,slots)).toBe(false)
  expect(positions(s)).toEqual(before)
 }
 expect(assign(s,[])).toBe(true)
 expect(squad(s)).toBeUndefined()
})
it('follows a plant through evolution, transplantation, storage and replacement',()=>{
 const s=game()
 assign(s,lineup)
 const oldHit=squad(s)![0].hit
 expect(evolve(s,8,9)).toBe(true)
 expect(squad(s)![0].hit).toBeGreaterThan(oldHit)
 expect(swap(s,8,9)).toBe(true)
 expect(positions(s)).toEqual([9,4,5])
 expect(storePlant(s,9)).toBe(true)
 expect(squad(s)).toBeUndefined()
 const saved=copy(s)!
 expect(plant(saved,11,0,true)).toBe(true)
 expect(positions(saved)).toEqual([11,4,5])
 expect(copy(saved)).toEqual(saved)
 expect(assign(s,draft(s))).toBe(true)
 expect(s.stock[0].role).toBeUndefined()
 expect(copy(s)).toEqual(s)
})
it('preserves every v9 seal and rejects partial, duplicate or pre-migration roles',()=>{
 const s=copy(old)!
 expect(s).toEqual({...old,...withSky(old),net:{best:Array(17).fill(0),run:null},journey:{best:[0,0,0],rare:[false,false,false],run:null},seals:[...old.seals,-1,-1]})
 assign(s,[4,6,7])
 expect(copy(s)).toEqual(s)
 expect(copy({...s,version:9,seals:old.seals})).toBeNull()
 s.beds[4]!.role=1
 expect(copy(s)).toBeNull()
 delete s.beds[4]!.role
 expect(copy(s)).toBeNull()
})
it('all 18 elemental branches have distinct path bonuses and both gifts increase their stat',()=>{
 for(let id=1;id<24;id++){
  if(id%4===0)continue
  const p=seedling(id,0)
  const a=profile({...p,path:1}),b=profile({...p,path:2})
  const values=({hit,block,heal,charge,burst}:typeof a)=>[hit,block,heal,charge,burst]
  expect(values(a)).not.toEqual(values(b))
  expect(profile({...p,path:1,bloom:1,gift:1}).charge).toBe(a.charge+4)
  expect(profile({...p,path:2,bloom:1,gift:2}).heal).toBe(b.heal+6)
 }
})
it('mutation bonuses apply at the intended boundaries',()=>{
 const bonus=(mutation:number,on:boolean)=>extra({...plantStats(0),mutation},on?49:50,on,on?80:79,on?1:0)
 expect(bonus(hour,true).charge-bonus(hour,false).charge).toBe(14)
 expect(bonus(sail,true).block-bonus(sail,false).block).toBe(15)
 expect(bonus(hive,true).heal-bonus(hive,false).heal).toBe(15)
 expect(bonus(eye,true).hit-bonus(eye,false).hit).toBe(16)
})
it('poison and shadow affect the acting member only',()=>{
 const resolve=(id:number,foe:number,turn:number,move=0)=>{
  const t=stats(null,[id,0,12].map(plantStats))
  return advance(foe,t,{...initial(foe,t),turn,enemy:150},move)!
 }
 expect(resolve(10,2,1).regen).toBe(0)
 expect(resolve(0,2,1).regen).toBe(27)
 expect(resolve(10,2,1,1)).toEqual(resolve(0,2,1,1))
 expect(resolve(22,1,0).drained).toBe(0)
 expect(resolve(0,1,0).drained).toBeGreaterThan(0)
 expect(resolve(22,0,1).hit-resolve(0,0,1).hit).toBe(18)
})
it('switches phase on the turn after crossing half health and keeps its own move order',()=>{
 const s=stats(null)
 const b={...initial(thorn,s),enemy:174}
 const next=advance(thorn,s,b,0)!.next
 expect(next.rage).toBe(1)
 expect(incoming(thorn,1,next.rage).name).toBe('Шипы ярости')
 expect(advance(thorn,s,next,1)!.next.rage).toBe(1)
 expect(incoming(thorn,2,next.rage).drain).toBe(45)
 expect(incoming(thorn,5,next.rage)).toEqual(incoming(thorn,1,next.rage))
 expect(advance(thorn,s,b,2)!.next.rage).toBeUndefined()
 expect(advance(thorn,s,{...b,enemy:173},2)!.next.rage).toBe(1)
})
it('can defeat the boss with seedlings, and validates both seals against real flasks and the active squad',()=>{
 const s:Grove=game()
 const sequence=[0,1,0,1,0,1,1,0]
 s.brews.fill(20)
 s.bottles[0]=s.bottles[3]=1
 expect(recordSeal(s,thorn,{id:0,grade:0},sequence)).toBe(false)
 assign(s,lineup)
 for(const grade of [0,3]){
  const sample={id:0,grade},team=squad(s)!
  const moves:number[]=[]
  let b=initial(thorn,stats(sample,team))
  while(b.result==='fight'){
   const tip=advise(thorn,sample,b,team)!
   moves.push(tip.first)
   b=replay(thorn,sample,moves,team).b
  }
  expect(b.result).toBe('won')
  if(!grade)expect(moves).toEqual(sequence)
  expect(recordSeal(s,thorn,sample,moves.slice(1))).toBe(false)
  expect(recordSeal(s,thorn,sample,moves)).toBe(true)
  expect(recordSeal(s,thorn,sample,moves)).toBe(false)
  expect(s.bottles[grade]).toBe(1)
 }
 expect(copy(s)?.seals.slice(-2)).toEqual([0,3])
})
