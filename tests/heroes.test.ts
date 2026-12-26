import {expect,it} from 'vitest'
import {validate,ids,roster,start,duplicate,stages,action,advance,stats,cap} from '../src/modules/heroes'
it('uses copies up to the rarity limit, then awards shards',()=>{
 for(const id of ids){
  const max=({SSR:18,SR:4,R:3})[roster[id].rarity]
  let p=start()
  for(let i=2;i<=max;i++){
   const result=duplicate(id,p)
   expect(result.shards).toBe(0)
   expect(result.hero.stars).toBe(i)
   p=result.hero
  }
  expect(duplicate(id,p)).toEqual({hero:p,shards:1})
  expect(()=>stages(id,max+1)).toThrow()
 }
})
it('has every level, including breaks at former star caps',()=>{
 for(const [i,last] of [35,50,65,80,150].entries()){
  const all=stages('cel',i+1)
  expect(new Set(all.map(p=>p.level)).size).toBe(last)
  const p=all.at(-1)!
  expect(advance('cel',p)).toBe(p)
  if(last===50||last===80)expect(action(duplicate('cel',p).hero)).toBe('break')
 }
 const both=stages('cel',5).filter(p=>p.level===95)
 expect(both.map(cap)).toEqual([150,150])
 expect(both.map(action)).toEqual(['break','level'])
 expect(stages('cel',5).at(-1)?.breaks).toEqual([10,20,30,40,50,60,70,80,90,95])
})
it('shows the combat stats of a new mage',()=>{
 expect(stats('cel',start())).toEqual([1992,207,expect.closeTo(63.25,8),0.9])
})
it('accepts all reachable stages and rejects impossible combinations',()=>{
 for(const id of ids){
  const all=Array.from({length:({SSR:18,SR:4,R:3})[roster[id].rarity]},(_,i)=>stages(id,i+1)).flat()
  expect(all.length).toBeGreaterThan(150)
  for(const p of all){
   validate(id,p)
   validate(id,duplicate(id,p).hero)
  }
 }
 for(const bad of [
  {...start(),level:0},{...start(),stars:1.5},{...start(),level:11},
  {...start(),breaks:[10]},{stars:2,level:50,breaks:[10,20,30,40,50]},
  {stars:2,level:22,breaks:[20,10]},{stars:2,level:21,breaks:[10,10]},
  {stars:5,level:96,breaks:[10,20,30,40,50,60,70,80,90]}
 ]){
  expect(()=>advance('cel',bad)).toThrow()
  expect(()=>duplicate('cel',bad)).toThrow()
  expect(()=>stats('cel',bad)).toThrow()
 }
 expect(()=>validate('cat',{...start(),stars:4})).toThrow()
})
it('uses battle growth and fixed speed at legacy limits for every rarity',()=>{
 const expected={tiger:[22991,1499,1041.25,1],fox:[12689,995,expect.closeTo(554.4,8),1],cel:[18040,1874,572.6875,0.9],wolf:[21949,652,1267.2,0.85],cat:[7904,723,365.4,1.15]}
 for(const id of Object.keys(expected) as (keyof typeof expected)[]){
  const final=stages(id,{cel:5,wolf:4,cat:3,fox:4,tiger:5}[id]).filter(p=>p.level<=100).at(-1)!
  expect(stats(id,final)).toEqual(expected[id])
 }
})
