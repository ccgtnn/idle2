import {it,expect} from 'vitest'
import {start} from '../src/modules/garden/magic/state'
import {restore} from '../src/modules/garden/magic/save'
import {limit} from '../src/modules/garden/magic/catalog'
import {experiment} from '../src/modules/garden/magic/experiments/rules'
import {pairs,offset,quantity} from '../src/modules/garden/magic/experiments/catalog'
import {studies} from '../src/modules/garden/magic/studies/catalog'
import {matches,hint,submit} from '../src/modules/garden/magic/studies/rules'
const copy=(s:unknown)=>restore(JSON.stringify(s))
function prepare(slot:number){
 const s=start(1000)
 s.materials.fill(100)
 s.wings.fill(40,0,11)
 s.caught.fill(true,0,11)
 const id=Math.floor((slot-offset)/15),q=Math.floor((slot-offset)/5)%3
 if(slot%5===3)s.brews.fill(17)
 for(let t=0;t<=q;t++)expect(experiment(s,id,pairs[id].wing)).toBe(true)
 return s
}
it('every permitted sample has a solution',()=>{
 let count=0
 studies.forEach((_,k)=>{
  for(let slot=offset;slot<offset+pairs.length*15;slot++)if(matches(k,slot)){
   expect(hint(k,slot,[]),k+' / '+slot).toBeTruthy()
   count++
  }
 })
 expect(count).toBe(274)
},20000)
it.each([55,70,90,120,170,143].map((slot,k)=>({slot,k})))('study $k pays once and survives reload',({slot,k})=>{
 const s=prepare(slot),before=structuredClone(s),actions:number[]=[]
 const {item,wing}=studies[k]
 for(let i=0;i<8;i++){
  const h=hint(k,slot,actions)
  if(!h)break
  actions.push(h.move)
 }
 expect(s).toEqual(before)
 expect(submit(s,k,{slot,actions})).toBe(true)
 expect(submit(s,k,{slot,actions})).toBe(false)
 expect(quantity(s,slot)).toBe(quantity(before,slot)-1)
 expect(s.wings[wing]).toBe(before.wings[wing]+1)
 expect(s.materials[item]).toBe(before.materials[item]+4)
 expect(s.journey).toEqual(before.journey)
 actions.push(0)
 expect(s.experiments.reports[k]!.actions).not.toEqual(actions)
 expect(copy(s)).toEqual(s)
 s.experiments.stock[slot-offset]++
 expect(copy(s)).toBeNull()
 s.experiments.stock[slot-offset]--
 s.experiments.reports[k]!.actions.push(0)
 expect(copy(s)).toBeNull()
})
it('refuses incomplete tasks and overflow without charging',()=>{
 const s=prepare(70)
 s.materials[0]=limit
 const before=structuredClone(s)
 expect(submit(s,1,{slot:70,actions:[0,0,0,0,0]})).toBe(false)
 expect(submit(s,0,{slot:70,actions:[0,0,0,0,0]})).toBe(false)
 expect(s).toEqual(before)
})
it('migrates schema 16 with its original stock and empty reports',()=>{
 const s=prepare(55)
 const {reports,...experiments}=s.experiments
 expect(copy({...s,version:16,experiments})).toEqual(s)
 expect(copy({...s,version:16})).toBeNull()
})

import {infusion,awaken} from '../src/modules/garden/magic/studies/awakening'
import {bank,form} from '../src/modules/garden/magic/catalog'
import {visitors} from '../src/modules/garden/magic/traps'
it.each([55,70,90,120,170,143].map((slot,k)=>({slot,k})))('awakening $k supports all six choices and preserves progress',({slot,k})=>{
 const s=prepare(slot),actions:number[]=[]
 const {item,wing}=studies[k]
 const i=s.beds.findIndex(p=>p?.id===item*4)
 expect(infusion(s,k,i,item*4+1,1)).toBeNull()
 for(let n=0;n<8;n++){
  const h=hint(k,slot,actions)
  if(!h)break
  actions.push(h.move)
 }
 expect(submit(s,k,{slot,actions})).toBe(true)
 for(let id=item*4+1;id<=item*4+3;id++)for(const path of [1,2]){
  const t=structuredClone(s),f=form(id)!
  expect(awaken(t,k,i,id,path)).toBe(true)
  expect(t.beds[i]).toEqual({...s.beds[i],id,path})
  expect(t.materials[item]).toBe(s.materials[item]-2)
  expect(t.materials[f.cost]).toBe(s.materials[f.cost]-1)
  expect(t.wings[wing]).toBe(s.wings[wing]-1)
  expect(visitors(t,bank(i))).toContain(f.element)
  expect(copy(t)).toEqual(t)
  t.wings[wing]++
  const grown=structuredClone(t)
  expect(awaken(t,k,i,id,path)).toBe(false)
  expect(awaken(t,k,i,id===item*4+1?id+1:id-1,3-path)).toBe(false)
  expect(t).toEqual(grown)
  expect(awaken(t,k,i,id,3-path)).toBe(true)
  expect(t.beds[i]).toEqual({...grown.beds[i],path:3-path})
  expect(copy(t)).toEqual(t)
 }
})
it('rejects missing stock, wrong families and invalid choices atomically',()=>{
 const s=prepare(55)
 expect(submit(s,0,{slot:55,actions:[0,0,0,0,0]})).toBe(true)
 for(const [i,id,path] of [[4,0,1],[5,1,1],[4,5,2],[4,1,0],[4,1,3],[3,1,1]]){
  const before=structuredClone(s)
  expect(awaken(s,0,i,id,path)).toBe(false)
  expect(s).toEqual(before)
 }
 for(const [stock,n] of [[s.materials,5],[s.materials,0],[s.wings,16]] as const){
  const old=stock[n]
  stock[n]=0
  const before=structuredClone(s)
  expect(awaken(s,0,4,1,1)).toBe(false)
  expect(s).toEqual(before)
  stock[n]=old
 }
})

import {aim,baitTrap,capture,emptyCage,improve,nextWing} from '../src/modules/garden/magic/traps'
import {storePlant} from '../src/modules/garden/magic/grove'
function baitGarden(){
 const s=prepare(55)
 expect(submit(s,0,{slot:55,actions:[0,0,0,0,0]})).toBe(true)
 expect(awaken(s,0,4,1,1)).toBe(true)
 expect(aim(s,0,1)).toBe(true)
 return s
}
it('one paid flight survives reload, does not advance rotation and resumes the old target',()=>{
 const s=baitGarden(),old=structuredClone(s)
 expect(baitTrap(s,0,1)).toBe(true)
 expect(nextWing(s,0)).toBe(16)
 expect(s.materials[0]).toBe(old.materials[0]-2)
 expect(s.wings[1]).toBe(old.wings[1]-1)
 expect(visitors(s,0)).not.toContain(16)
 const saved=copy(s)!
 expect(saved).toEqual(s)
 expect(baitTrap(s,0,1)).toBe(false)
 expect(aim(s,0,0)).toBe(false)
 expect(s).toEqual(saved)
 const c=s.cages[0]
 s.clock=c.next-1
 expect(capture(s,0)).toBe(false)
 s.clock++
 expect(capture(s,0)).toBe(true)
 expect(c.catches).toEqual([16])
 expect(c.cursor).toBe(0)
 expect(nextWing(s,0)).toBe(1)
 expect(copy(s)).toEqual(s)
 saved.clock+=1000000000
 expect(capture(saved,0)).toBe(true)
 expect(saved.cages[0].catches).toEqual([16,1,1])
 expect(emptyCage(saved,0)).toBe(true)
 expect(saved.wings[16]).toBe(1)
 expect(copy(saved)).toEqual(saved)
})
it('paid flight keeps its deadline even if upgraded and emptied of plants',()=>{
 const s=baitGarden()
 baitTrap(s,0,1)
 const c=s.cages[0],end=c.next
 s.clock+=3000
 expect(improve(s,0)).toBe(true)
 for(const i of [4,5,8])expect(storePlant(s,i)).toBe(true)
 expect(c.next).toBe(end)
 expect(copy(s)).toEqual(s)
 s.clock=end+50000
 capture(s,0)
 expect(c.catches).toEqual([16])
 expect(c.next).toBe(0)
 expect(copy(s)).toEqual(s)
})
it('no spending on invalid side, form, missing ingredients or full trap',()=>{
 const s=baitGarden()
 for(const [side,id] of [[1,1],[0,2],[0,0],[-1,1],[0,99]]){
  const before=structuredClone(s)
  expect(baitTrap(s,side,id)).toBe(false)
  expect(s).toEqual(before)
 }
 for(const [n,w,catches] of [[1,1,0],[2,0,0],[2,1,3]]){
  s.materials[0]=n
  s.wings[1]=w
  s.cages[0].catches=Array(catches).fill(0)
  const before=structuredClone(s)
  expect(baitTrap(s,0,1)).toBe(false)
  expect(s).toEqual(before)
 }
})
it('rejects corrupt bait or missing report',()=>{
 const s=baitGarden()
 baitTrap(s,0,1)
 for(const id of [0,-1,2,100,1.5]){
  s.cages[0].bait=id
  expect(copy(s)).toBeNull()
 }
 s.cages[0].bait=1
 s.experiments.reports[0]=null
 expect(copy(s)).toBeNull()
})
