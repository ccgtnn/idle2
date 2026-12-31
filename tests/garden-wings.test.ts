import {withSky} from './mobile/garden/sky-migration.mjs'
import {it,expect} from 'vitest'
import old from './mobile/garden/garden-v110.json'
import {restore} from '../src/modules/garden/magic/save'
import {seedling,start,type Grove} from '../src/modules/garden/magic/state'
import {evolve,swap,storePlant,plant} from '../src/modules/garden/magic/grove'
import {aim,capture,visitors,emptyCage} from '../src/modules/garden/magic/traps'
import {arts} from '../src/modules/garden/magic/wings/catalog'
import {tuition,learn,equip} from '../src/modules/garden/magic/wings/train'
import {assign,profile,squad} from '../src/modules/garden/magic/trial/squad'
import {advance,stats,initial,thorn,replay,actionName,type Battle} from '../src/modules/garden/magic/trial/battle'
import {recordSeal} from '../src/modules/garden/magic/trial/seals'
import {advise} from '../src/modules/garden/magic/trial/advice'
import {depart,step,travel,progress,scout,retry} from '../src/modules/garden/magic/journey/route'
const copy=(s:unknown)=>restore(JSON.stringify(s))
function ready(){
 const s=copy(old)!
 s.brews.fill(30)
 s.materials.fill(60)
 for(const a of arts)s.bottles[a.recipe*5]=6
 s.journey.best.fill(15);s.journey.rare.fill(true)
 return s
}
function play(s:Grove){
 const run=s.journey.run!
 for(let j=0;j<8;j++){
  const v=progress(run)!
  if(v.b.result==='won')break
  const a=advise(v.leg.foe,v.sample,v.b,v.team)!
  expect(step(s,a.first)).toBe(true)
 }
 expect(progress(run)?.b.result).toBe('won')
}
it('imports a v11 trophy and honours unlocks before allowing a lesson',()=>{
 const s=copy(old)!
 expect(s).toEqual({...old,...withSky(old),net:{best:Array(17).fill(0),run:null}})
 expect(tuition(s,4,1)?.lock).toContain('Ледяной ключ')
 expect(tuition(s,4,3)?.lock).toBe('')
 expect(tuition(s,4,4)?.lock).toContain('Живая роса')
 expect(learn(s,4,3)).toBe(false)
 s.bottles[15]=1
 s.journey.rare[1]=false
 expect(learn(s,4,3)).toBe(true)
 expect(tuition(s,4,4)?.lock).toContain('вредным')
 expect(learn(s,4,4)).toBe(false)
 expect(copy(s)).toEqual(s)
})
it('teaches each plant separately, charging once at the lowest available grade',()=>{
 const s=ready()
 s.bottles[16]=1
 const before=structuredClone(s)
 for(const args of [[4,2],[4,8],[7,1],[4,0],[4,NaN],[5,1],[4,3.5]]){
  expect(learn(s,args[0],args[1])).toBe(false)
 }
 expect(s).toEqual(before)
 expect(learn(s,4,3)).toBe(true)
 expect(s.bottles[15]).toBe(5)
 expect(s.bottles[16]).toBe(1)
 expect(s.materials[2]).toBe(56)
 expect(learn(s,4,3)).toBe(false)
 expect(equip(s,6,3)).toBe(false)
 expect(learn(s,4,4)).toBe(true)
 expect(s.materials[2]).toBe(50)
 const after=structuredClone(s)
 expect(equip(s,4,3)).toBe(true)
 expect(equip(s,4,0)).toBe(true)
 expect(equip(s,4,4)).toBe(true)
 expect(s.materials).toEqual(after.materials)
 expect(s.bottles).toEqual(after.bottles)
 expect(copy(s)).toEqual(s)
})
it('each active wing is a real trap target and survives transplantation and storage',()=>{
 const s=ready()
 for(const x of arts){
  expect(learn(s,4,x.id)).toBe(true)
  expect(visitors(s,0)).toContain(x.wing)
  if(s.cages[0].target!==x.wing)expect(aim(s,0,x.wing)).toBe(true)
  s.clock=s.cages[0].next
  capture(s,0)
  expect(s.cages[0].catches).toContain(x.wing)
  emptyCage(s,0)
  expect(copy(s)).toEqual(s)
 }
 swap(s,4,11)
 expect(s.cages[0].target).toBe(-1)
 expect(visitors(s,1)).toContain(14)
 storePlant(s,11)
 expect(copy(s)).toEqual(s)
 plant(s,5,s.stock.length-1,true)
 expect(s.beds[5]!.skill).toBe(6)
 expect(s.beds[5]!.learned).toEqual([1,2,3,4,5,6])
})
it('keeps different plant histories separate when assigning overlapping copies of one species',()=>{
 const s=ready()
 plant(s,5,0)
 evolve(s,5,1)
 learn(s,4,3);learn(s,5,3);learn(s,4,1)
 assign(s,[5,4,6])
 depart(s)
 learn(s,5,5)
 expect(copy(s)).toEqual(s)
 const r=s.journey.run!
 expect(r.crew[0].learned).toEqual([3])
 expect(r.crew[0].skill).toBe(3)
 expect(s.beds[5]?.skill).toBe(5)
 r.crew[0].learned=[3,1]
 expect(copy(s)).toBeNull()
})
function execute(skill:number,foe=0,patch:Partial<Battle>={},special=true){
 const t=stats(null,[profile({...seedling(1,0),skill})])
 return advance(foe,t,{...initial(foe,t),hp:60,...patch},special?3:0)!
}
it('ice protects energy or reflects damage, without double-counting ordinary armour',()=>{
 const hit=execute(1,1,{turn:2,energy:28})
 expect(hit.hurt).toBeGreaterThan(0)
 expect(hit.drained).toBe(0)
 expect(execute(1,1,{turn:2,energy:28},false).drained).toBe(40)
 const mirror=execute(2,0,{turn:1}),base=execute(2,0,{turn:1},false)
 expect(mirror.hit-base.hit).toBe(26)
 expect(mirror.block-base.block).toBe(26)
 expect(execute(2,0,{turn:2}).hit).toBe(execute(2,0,{turn:2},false).hit)
})
it('spores restore health within the cap or steal it and prevent regeneration',()=>{
 expect(execute(3).healed).toBe(40)
 expect(execute(3,0,{hp:177}).healed).toBe(3)
 const a=execute(4,2,{turn:1})
 expect(a.regen).toBe(0)
 expect(a.healed).toBe(32)
 expect(execute(4,2,{turn:1,enemy:5}).healed).toBe(5)
})
it('fire triggers a storm or pierces armour',()=>{
 expect(execute(5,0,{energy:30}).storm).toBe(true)
 expect(execute(5,0,{energy:30},false).storm).toBe(false)
 expect(execute(6).hit-execute(6,0,{},false).hit).toBe(32)
 expect(execute(6,0,{turn:1}).hit-execute(6,0,{turn:1},false).hit).toBe(44)
})
it('shares one use among all roles, restores it on undo and refreshes at the next encounter',()=>{
 const s=ready()
 learn(s,4,3);learn(s,6,1)
 depart(s)
 expect(step(s,5)).toBe(false)
 expect(step(s,4)).toBe(true)
 expect(step(s,3)).toBe(false)
 expect(copy(s)).toEqual(s)
 retry(s,true)
 expect(step(s,3)).toBe(true)
 equip(s,4,0)
 expect(copy(s)).toEqual(s)
 play(s)
 const preview=scout(s,2,1,-1)!
 travel(s,2,1,-1)
 expect(progress(s.journey.run!)!.b.used).toBeUndefined()
 play(s)
 expect(progress(s.journey.run!)!.b.hp).toBe(preview.hp)
 expect(copy(s)).toEqual(s)
})
it('the adviser can spend a wing, comparison and seals replay the same instructions',()=>{
 const s=ready()
 learn(s,4,5);learn(s,4,6)
 const team=squad(s)!
 const sample={id:7,grade:0}
 const b={...initial(thorn,stats(sample,team)),enemy:68,turn:7}
 expect(advise(thorn,sample,b,team)!.first).toBe(3)
 expect(actionName(3,team)).toBe('Комета · Удар')
 const moves=[3]
 while(moves.length<8){
  const v=replay(thorn,sample,moves,team)
  if(v.b.result!=='fight')break
  moves.push(advise(thorn,sample,v.b,team)!.first)
 }
 expect(replay(thorn,null,moves,team).log[0].skill).toBe(6)
 expect(recordSeal(s,thorn,sample,[3,3,...moves.slice(2)])).toBe(false)
 expect(recordSeal(s,thorn,sample,moves)).toBe(true)
 expect(copy(s)).toEqual(s)
})
it('protects old saves and rejects missing unlocks, duplicate ids and illegal moves',()=>{
 const s=ready()
 learn(s,4,3);learn(s,4,4);depart(s);step(s,3)
 const change=(edit:(x:Grove)=>void)=>{
  const x=structuredClone(s)
  edit(x)
  expect(copy(x)).toBeNull()
 }
 change(x=>x.beds[4]!.skill=1)
 change(x=>x.beds[4]!.learned=[4])
 change(x=>x.beds[4]!.learned=[3,4,4])
 change(x=>x.journey.run!.legs[0].actions.push(3))
 change(x=>x.journey.rare[1]=false)
 change(x=>x.brews[3]=x.bottles[15])
 expect(copy({...s,version:11})).toBeNull()
 expect(copy({...start(1),version:18})).toBeNull()
})
