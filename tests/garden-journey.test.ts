import {withSky} from './mobile/garden/sky-migration.mjs'
import {it,expect} from 'vitest'
import old from './mobile/garden/garden-v100.json'
import {start,type Grove} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {assign,draft} from '../src/modules/garden/magic/trial/squad'
import {advise} from '../src/modules/garden/magic/trial/advice'
import {thorn} from '../src/modules/garden/magic/trial/battle'
import {limit} from '../src/modules/garden/magic/catalog'
import {evolve,swap,storePlant} from '../src/modules/garden/magic/grove'
import {newJourney,scout,depart,progress,step,travel,changeRest,retry,loot,finish,branches,camp} from '../src/modules/garden/magic/journey/route'
const copy=(s:unknown)=>restore(JSON.stringify(s))
function ready(){
 const s=copy(old)!
 expect(depart(s)).toBe(true)
 return s
}
function win(s:Grove){
 for(let i=0;i<8;i++){
  const c=progress(s.journey.run!)!
  if(c.b.result==='won')return
  const a=advise(c.leg.foe,c.sample,c.b,c.team)!
  expect(step(s,a.first)).toBe(true)
 }
 expect(progress(s.journey.run!)?.b.result).toBe('won')
}
function complete(s:Grove,foe=2,slot=1){
 win(s)
 expect(travel(s,foe,0,slot)).toBe(true)
 win(s)
 expect(travel(s,thorn,0,-1)).toBe(true)
 win(s)
}
it('migrates the previous standalone build without changing seals, roster, catches or flasks',()=>{
 expect(copy(old)).toEqual({...old,...withSky(old),net:{best:Array(17).fill(0),run:null},journey:newJourney()})
 expect(copy({...old,journey:newJourney()})).toBeNull()
 expect(copy({...old,version:11})).toBeNull()
})
it('requires three active plants and preserves their departure forms across upgrades and storage',()=>{
 const s=start(500)
 expect(depart(s)).toBe(false)
 assign(s,[8,4,5])
 expect(depart(s)).toBe(true)
 expect(depart(s)).toBe(false)
 const original=structuredClone(s.journey.run)
 evolve(s,8,9);swap(s,4,7);storePlant(s,7);assign(s,[])
 expect(s.journey.run).toEqual(original)
 expect(copy(s)).toEqual(s)
})
it('keeps health and energy, caps rest and applies a health penalty for a single battle',()=>{
 expect(camp(155,84,0,180)).toEqual({hp:180,energy:84})
 expect(camp(155,84,1,180)).toEqual({hp:155,energy:99})
 const s=ready()
 win(s)
 const pre=progress(s.journey.run!)!
 expect(travel(s,2,1,1)).toBe(true)
 const c=progress(s.journey.run!)!
 expect(c.b.hp).toBe(Math.round(pre.b.hp*.9))
 expect(c.s.hp).toBe(162)
 expect(c.b.energy).toBe(pre.b.energy+40)
 expect(s.bottles[1]).toBe(0)
 expect(copy(s)).toEqual(s)
 win(s)
 const after=progress(s.journey.run!)!
 expect(travel(s,thorn,1,-1)).toBe(true)
 const last=progress(s.journey.run!)!
 expect(last.b.hp).toBe(Math.round(after.b.hp*180/162))
 expect(last.s.hp).toBe(180)
})
it('does not skip an encounter, spend a second flask, charge on retries or overwrite a win',()=>{
 const s=ready()
 s.bottles[1]++
 expect(travel(s,2,0,1)).toBe(false)
 expect(changeRest(s)).toBe(false)
 win(s)
 for(const [foe,rest,slot] of [[thorn,0,-1],[2,2,-1],[1,0,0],[2,0,-2],[2,0,55],[2,0,.1]]){
  expect(travel(s,foe,rest,slot)).toBe(false)
 }
 expect(s.bottles[1]).toBe(2)
 expect(step(s,0)).toBe(false)
 expect(travel(s,1,0,1)).toBe(true)
 step(s,0);step(s,1);retry(s,true)
 expect(progress(s.journey.run!)!.b.turn).toBe(1)
 changeRest(s)
 expect(progress(s.journey.run!)!.b.turn).toBe(0)
 win(s)
 expect(travel(s,thorn,0,1)).toBe(false)
 expect(s.bottles[1]).toBe(1)
 expect(finish(s)).toBe(false)
})
it('all three routes can be won by the suggested starter roster without a potion',()=>{
 for(const {foe} of branches){
  const s=start(1000)
  assign(s,draft(s));depart(s);win(s)
  travel(s,foe,foe===1?0:1,-1);win(s)
  travel(s,thorn,0,-1);win(s)
  expect(loot(s)?.rare).toBe(false)
  expect(finish(s)).toBe(true)
  expect(copy(s)).toEqual(s)
 }
})
it('delivers each reward once, keeps the best turn count and leaves trials unchanged',()=>{
 for(const [k,x] of branches.entries()){
  const s=ready()
  s.bottles[1]=2
  const items=s.materials[x.material],wings=s.wings[x.wing]
  complete(s,x.foe,-1)
  expect(finish(s)).toBe(true)
  expect(s.journey.rare[k]).toBe(false)
  const score=s.journey.best[k]
  for(let n=0;n<2;n++){
   depart(s);complete(s,x.foe)
   expect(loot(s)?.rare).toBe(!n)
   const loaded=copy(s)!
   expect(finish(loaded)).toBe(true)
   expect(finish(loaded)).toBe(false)
   expect(finish(s)).toBe(true)
   expect(s).toEqual(loaded)
  }
  expect(s.materials[x.material]).toBe(items+6)
  expect(s.wings[x.wing]).toBe(wings+1)
  expect(s.journey.best[k]).toBeLessThanOrEqual(score)
  expect(s.seals).toEqual(old.seals)
  expect(copy(s)).toEqual(s)
 }
})
it('supports a helpful potion on the last leg without granting a hardship trophy',()=>{
 const s=ready()
 s.brews.fill(20);s.bottles[3]=1
 win(s);travel(s,2,1,-1);win(s)
 expect(travel(s,thorn,0,3)).toBe(true)
 expect(progress(s.journey.run!)!.s.hp).toBe(189)
 win(s)
 expect(loot(s)?.rare).toBe(false)
 expect(finish(s)).toBe(true)
 expect(copy(s)).toEqual(s)
})
it('prevents partial payout at the inventory limit and allows a later claim',()=>{
 const s=ready()
 complete(s)
 s.wings[13]=limit
 const before=structuredClone(s)
 expect(finish(s)).toBe(false)
 expect(s).toEqual(before)
 s.wings[13]--;s.materials[2]=limit-5
 expect(finish(s)).toBe(false)
 s.materials[2]--
 expect(finish(s)).toBe(true)
 expect(copy(s)).toEqual(s)
})
it('rejects forged actions, stages, members, unearned ranks and malformed records',()=>{
 const s=ready()
 complete(s)
 const corrupt=(fn:(v:Grove)=>void)=>{
  const v=structuredClone(s)
  fn(v)
  expect(copy(v)).toBeNull()
 }
 corrupt(v=>v.journey.run!.legs[0].actions.pop())
 corrupt(v=>v.journey.run!.legs[1].actions.push(1))
 corrupt(v=>v.journey.run!.legs[0].actions[0]=3)
 corrupt(v=>v.journey.run!.legs[0].foe=thorn)
 corrupt(v=>v.journey.run!.legs[2].slot=1)
 corrupt(v=>v.journey.run!.legs[1].slot=4)
 corrupt(v=>v.journey.run!.crew[1].mutation=3)
 corrupt(v=>v.journey.run!.crew[2].role=1)
 corrupt(v=>v.journey.best[1]=25)
 corrupt(v=>v.journey.rare[2]=true)
 corrupt(v=>v.journey.run!.legs[2].actions=Array(9999).fill(1))
})

it('scouts without spending or advancing and predicts the exact outcome of the suggested moves',()=>{
 const s=ready()
 expect(scout(s,2,0,1)).toBeNull()
 win(s)
 const before=structuredClone(s)
 const result=scout(s,2,1,1)!
 expect(s).toEqual(before)
 travel(s,2,1,1);win(s)
 const c=progress(s.journey.run!)!
 expect(result).toEqual({first:c.leg.actions[0],turn:c.b.turn,hp:c.b.hp})
})
