import {expect,it} from 'vitest'
import {ids,start,duplicate,stages,action,advance,stats,cap} from '../src/modules/heroes'
it('uses copies up to the rarity limit, then awards shards',()=>{
 for(const id of ids){
  const max={cel:5,wolf:4,cat:3}[id]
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
 for(const [i,last] of [35,50,65,80,100].entries()){
  const all=stages('cel',i+1)
  expect(new Set(all.map(p=>p.level)).size).toBe(last)
  const p=all.at(-1)!
  expect(advance(p)).toBe(p)
  if(last===50||last===80)expect(action(duplicate('cel',p).hero)).toBe('break')
 }
 const both=stages('cel',5).filter(p=>p.level===95)
 expect(both.map(cap)).toEqual([95,100])
 expect(both.map(action)).toEqual(['break','level'])
 expect(stages('cel',5).at(-1)?.breaks).toEqual([10,20,30,40,50,60,70,80,90,95])
})
it('matches Idle 1 mage stats',()=>{
 expect(stats('cel',start())).toEqual([1047,269,83,1.346])
})
