import {it,expect} from 'vitest'
import {start,seedling,type Grove} from '../src/modules/garden/magic/state'
import {activate,claim,clue,guardians,summon,trace,track} from '../src/modules/garden/magic/journal'
import {evolve,gatherAll,swap,tick,yieldAt} from '../src/modules/garden/magic/grove'
import {restore} from '../src/modules/garden/magic/save'
import {brew,brewMs} from '../src/modules/garden/magic/lab'
import {aim,emptyCage,flight} from '../src/modules/garden/magic/traps'
import {cap} from '../src/modules/garden/magic/traits'
const t=1800000000000
const copy=(s:Grove)=>restore(JSON.stringify(s))!
function iceAndFire(){
 const s=start(t)
 gatherAll(s)
 evolve(s,4,1)
 evolve(s,5,13)
 aim(s,0,6)
 tick(s,t+16000)
 emptyCage(s,0)
 expect(brew(s,6)).toBe(true)
 tick(s,t+40000)
 return s
}
it('credits previous work on v1 import, retains timers and never auto-claims twice',()=>{
 const s=iceAndFire()
 const {journal,twins,queue,hunts,seals,journey,net,sky,experiments,...legacy}=s
 const old={...legacy,wings:s.wings.slice(0,11),caught:s.caught.slice(0,11),beds:s.beds.map(p=>{if(!p)return null;const {bloom,gift,...original}=p;return original})}
 const migrated=restore(JSON.stringify({...old,version:1}))!
 expect(migrated).toEqual(s)
 expect(claim(migrated,1)).toBe(false)
 expect(claim(migrated,0)).toBe(true)
 const saved=copy(migrated)
 expect(claim(saved,0)).toBe(false)
 expect(saved.materials).toEqual(s.materials.map(x=>x+2))
 expect(claim(saved,1)).toBe(true)
 expect(claim(saved,2)).toBe(true)
 expect(summon(saved,0)).toBe(true)
 expect(saved.bottles[30]).toBe(0)
 expect(summon(copy(saved),0)).toBe(false)
 expect(saved.journal.focus).toBe(1)
 expect(copy(saved)).toEqual(saved)
})
it('guards against invalid journal progress and corrupted v1 imports',()=>{
 const s=start(t)
 expect(claim(s,0)).toBe(false)
 expect(restore(JSON.stringify({...s,version:1}))).toBeNull()
 for(const bad of [{step:1},{focus:5},{found:[true,false,false,false]},{active:0},{step:0.5},{found:[]}])
  expect(restore(JSON.stringify({...s,journal:{...s.journal,...bad}}))).toBeNull()
 const {journal,twins,queue,hunts,seals,journey,net,sky,experiments,...legacy}=s
 const old={...legacy,wings:s.wings.slice(0,11),caught:s.caught.slice(0,11),beds:s.beds.map(p=>{if(!p)return null;const {bloom,gift,...original}=p;return original})}
 expect(restore(JSON.stringify({...old,version:1,supply:-1}))).toBeNull()
})
it('counts corners and finds the longest matching prefix independently of bed order',()=>{
 const s=start(t)
 for(const [i,id] of [[4,5],[6,5],[7,14],[11,21],[10,17]])s.beds[i]=seedling(id,t)
 expect(trace(s,[4,2,1,7])).toEqual([6,7,11,10])
 expect(trace(s,[4,1])).toEqual([4])
 expect(trace(s,[4,2,4])).toEqual([6,7])
 s.beds[5]=seedling(2,t)
 expect(trace(s,[2,4,7])).toEqual([7,6,10])
 s.beds[7]=null
 expect(trace(s,[2,4,7])).toEqual([5,4])
})
it('requires the current formation, and only consumes the lowest available flask once',()=>{
 const s=iceAndFire()
 expect(summon(s,0)).toBe(false)
 for(const id of [0,1,2])claim(s,id)
 swap(s,5,9)
 expect(summon(s,0)).toBe(false)
 expect(s.bottles[30]).toBe(1)
 swap(s,9,5)
 s.brews[6]+=20;s.brews[3]=s.brews[2]=1
 s.bottles[31]=1
 expect(summon(s,0)).toBe(true)
 expect(s.bottles[31]).toBe(1)
 expect(s.bottles[30]).toBe(0)
 expect(copy(s)).toEqual(s)
})
it('can invite all four guardians and swap buffs without cumulative effects',()=>{
 const s=iceAndFire()
 for(const id of [0,1,2])claim(s,id)
 expect(activate(s,1)).toBe(false)
 expect(track(s,3)).toBe(true)
 for(const [id,forms] of [[1,13],[2,22,6],[11,15,7],[5,2,21,9]].entries()){
  forms.forEach((f,k)=>{s.beds[[4,5,9,8][k]]=seedling(f,t);s.known[f]=true})
  const e=guardians[id].potion
  s.bottles[e*5]=s.brews[e]=1;s.caught[e]=true
  expect(clue(s,id).ready).toBe(true)
  expect(summon(s,id)).toBe(true)
  expect(track(s,id)).toBe(false)
 }
 s.cages[0].target=-1
 expect(copy(s)).toEqual(s)
 expect(flight(s,0).count).toBe(2)
 expect(activate(s,2)).toBe(true)
 expect(cap(s,0)).toBe(9)
 expect(flight(s,0).count).toBe(1)
 const delay=brewMs(s,1)
 activate(s,1)
 expect(brewMs(s,1)).toBe(delay*.75)
 expect(cap(s,0)).toBe(6)
 s.beds[4]!.stored=1
 const base=yieldAt(s,4)
 activate(s,0)
 expect(yieldAt(s,4)).toBe(base+1)
 expect(brewMs(s,1)).toBe(delay)
 expect(activate(s,0)).toBe(false)
 expect(copy(s)).toEqual(s)
})
it('vacates a full cage on target change without losing its contents',()=>{
 const s=start(t)
 evolve(s,4,1)
 tick(s,t+60000)
 expect(s.cages[0].catches).toHaveLength(3)
 const caught=[...s.cages[0].catches]
 expect(aim(s,0,1)).toBe(true)
 expect(s.wings[0]+s.wings[1]).toBe(3)
 expect(s.wings[1]).toBe(caught.filter(v=>v===1).length)
 expect(s.cages[0].catches).toHaveLength(0)
 tick(s,t+68000)
 expect(s.cages[0].catches).toEqual([1])
})
