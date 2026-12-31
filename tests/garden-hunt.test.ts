import {it,expect} from 'vitest'
import {legends} from '../src/modules/garden/magic/legends'
import {step,claimWing,conditions} from '../src/modules/garden/magic/hunt'
import {trail,legal,nextSteps,hint,type Trail} from '../src/modules/garden/magic/trails'
import {seedling,start,type Grove} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {possible,brew,cancel,forecast} from '../src/modules/garden/magic/lab'
import {tick,storePlant,plant} from '../src/modules/garden/magic/grove'
import {limit} from '../src/modules/garden/magic/catalog'
import {visitors} from '../src/modules/garden/magic/traps'
const copy=(s:Grove)=>restore(JSON.stringify(s))
function count(t:Trail,a:number[]=[]):number{
 if(a.at(-1)===t.end)return 1
 return nextSteps(t,a).reduce((n,j)=>n+count(t,[...a,j]),0)
}
function solve(s:Grove,k:number){
 const h=s.hunts[k],t=trail(k,h.wins)
 while(h.path.at(-1)!==t.end){
  const j=hint(t,h.path)
  if(j===undefined||!step(s,k,j))throw Error('no solution')
 }
}
function fixture(k:number){
 const s=start(1800000449000)
 const x=legends[k],id=[1,2,1,5][k]
 s.beds[4]={...seedling(id,s.clock),bloom:[6,5,6,7][k],path:1,gift:2,mutation:x.host}
 s.known[id]=true
 s.brews.fill(9)
 s.caught.fill(true,0,17)
 s.watered=5
 s.journal={step:3,focus:0,found:[true,true,false,false],active:0}
 s.bottles[5*x.bait]=s.bottles[5*x.bait+1]=1
 return s
}
it('all 12 routes have one solution in every rotation and reflection',()=>{
 for(let k=0;k<4;k++)for(let n=0;n<24;n++){
  const t=trail(k,n)
  expect(count(t)).toBe(1)
  const s=start(1)
  s.hunts[k].wins=n
  solve(s,k)
  const path=s.hunts[k].path
  expect(legal(t,path)).toBe(true)
  expect(path.length).toBe(t.length-1)
  expect(new Set([t.start,...t.stones,...path]).size).toBe(t.size*t.size)
 }
})
it('blocks jumping, thorns, early finish and repeated visits, supports undo and reload',()=>{
 const s=start(123)
 for(const j of [0,1,14,15,10.5,33,-1])expect(step(s,0,j)).toBe(false)
 for(const j of [2,3,7,11])expect(step(s,0,j)).toBe(true)
 expect(step(s,0,3)).toBe(true)
 expect(s.hunts[0].path).toEqual([2,3])
 expect(copy(s)).toEqual(s)
 expect(step(s,0,6)).toBe(true)
 expect(s.hunts[0].path).toEqual([])
 solve(s,0)
 const saved=copy(s)
 expect(claimWing(s,0)).toBe(false)
 expect(s).toEqual(saved)
})
it('requires the matching living plant and a potion, preserves route in the nursery',()=>{
 for(const [k,x] of legends.entries()){
  const s=fixture(k)
  expect(claimWing(s,k)).toBe(false)
  solve(s,k)
  storePlant(s,4)
  const saved=copy(s)
  expect(claimWing(s,k)).toBe(false)
  expect(s).toEqual(saved)
  plant(s,4,0,true)
  s.bottles.fill(0)
  expect(claimWing(s,k)).toBe(false)
  s.bottles[x.bait*5+1]=1
  expect(conditions(s,k).ready).toBe(true)
  expect(claimWing(s,k)).toBe(true)
  expect(s.bottles.every(v=>!v)).toBe(true)
  expect(storePlant(s,4)).toBe(true)
  expect(copy(s)).toEqual(s)
 }
})
it('claims once, spends weakest potion and keeps special wings out of unattended traps',()=>{
 for(const [k,x] of legends.entries()){
  const s=fixture(k)
  solve(s,k)
  expect(claimWing(s,k)).toBe(true)
  expect(s.bottles.slice(x.bait*5,x.bait*5+2)).toEqual([0,1])
  expect(s.hunts[k]).toEqual({wins:1,path:[]})
  expect(s.caught[x.id]).toBe(true)
  expect(s.wings[x.id]).toBe(1)
  expect(visitors(s,0)).not.toContain(x.id)
  const saved=copy(s)
  expect(claimWing(s,k)).toBe(false)
  expect(s).toEqual(saved)
 }
})
it('each special wing produces two vials for three recipes without materials, counted as one brew',()=>{
 for(const [k,x] of legends.entries()){
  const s=fixture(k)
  solve(s,k);claimWing(s,k)
  s.materials.fill(0)
  for(let id=0;id<11;id++)expect(possible(s,id,x.id)).toBe(x.recipes.includes(id))
  for(const id of x.recipes){
   const q=copy(s)!
   expect(brew(q,id,x.id)).toBe(true)
   expect(copy(q)).toEqual(q)
   expect(q.job?.grade).toBe(2)
   tick(q,forecast(q).ready)
   expect(q.bottles[id*5+2]).toBe(2)
   expect(q.brews[id]).toBe(s.brews[id]+1)
   expect(q.twins[id]).toBe(1)
   expect(q.wings[x.id]).toBe(0)
   expect(q.materials).toEqual(s.materials)
   expect(copy(q)).toEqual(q)
  }
 }
})
it('refunds only the reserved star butterfly even at the material limit',()=>{
 const s=fixture(0)
 solve(s,0);claimWing(s,0)
 s.wings[0]=1
 brew(s,0)
 s.materials.fill(limit)
 expect(brew(s,1,17)).toBe(true)
 expect(copy(s)).toEqual(s)
 const order=s.queue[0]
 expect(cancel(s,order)).toBe(true)
 expect(cancel(s,order)).toBe(false)
 expect(s.wings[17]).toBe(1)
 expect(s.materials.every(v=>v===limit)).toBe(true)
 expect(copy(s)).toEqual(s)
})
it('rejects invalid paths, legendary cage catches, forged counts and invalid legacy fields',()=>{
 const s=fixture(0)
 for(const path of [[2,3,2],[14],[6],[2,3,11],[2.5]]){
  s.hunts[0].path=path
  expect(copy(s)).toBeNull()
  expect(claimWing(s,0)).toBe(false)
 }
 s.hunts[0].path=[]
 solve(s,0);claimWing(s,0)
 s.cages[1].catches=[17]
 expect(copy(s)).toBeNull()
 s.cages[1].catches=[0]
 s.wings[17]=2
 expect(copy(s)).toBeNull()
 s.wings[17]=1
 s.brews[2]=2
 expect(copy(s)).toBeNull()
 expect(restore(JSON.stringify({...start(1),version:7}))).toBeNull()
})
