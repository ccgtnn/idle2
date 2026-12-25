import {expect,it} from 'vitest'
import {begin,advance,draft,choose,room,visit,tick,resolveWave,damage} from '../src/modules/dungeon/battle'
import {foes,layout,caveRule} from '../src/modules/dungeon/floors'
const wave=(kind:number)=>({before:[0,1,2].map(id=>({id,kind})),removed:[0,1,2]})
it('repeats the route from the same seed and varies it between runs',()=>{
 for(let i=11;i<19;i++){
  expect(caveRule(i,43)).not.toBe(caveRule(i,44))
  expect(layout(i,43+i,43)).toEqual(layout(i,43+i,43))
 }
 expect(layout(11,54,43).rocks.length).toBe(4)
 expect(layout(11,55,44).rocks.length).toBe(0)
})
it('passes the mine boss with the same hero, hp, loot and perk ranks',()=>{
 const s={...begin(9,'tiger'),hp:60,charge:8,ore:24,gold:70,enemy:0,perks:{w00:1}}
 expect(advance(s)).toBe(s)
 const t=advance(choose(s,'w00'))
 expect(t).toMatchObject({hero:'tiger',hp:60,charge:8,ore:24,gold:70,round:10,perks:{w00:2}})
})
it('spores cap at 5 and clear on hearts',()=>{
 const s=tick(begin(10),foes[10].period*6)
 expect(s.spores).toBe(5)
 expect(damage(s)).toBe(12)
 expect(resolveWave(s,wave(2)).spores).toBe(0)
})
it('cave rules change real combat',()=>{
 const s=begin(12,'tiger')
 const vein={...s,rule:'vein' as const}
 expect(resolveWave(vein,wave(5)).ore).toBe(30)
 expect(damage(vein)).toBe(9)
 const bloom={...s,rule:'bloom' as const,hp:80,enemy:24}
 expect(tick(bloom,4300).enemy).toBe(28)
 expect(resolveWave(bloom,wave(2)).hp).toBe(86)
 const eclipse={...s,rule:'eclipse' as const}
 expect(resolveWave(eclipse,wave(1)).armor).toBe(3)
 expect(resolveWave(eclipse,wave(4)).charge).toBe(5)
})
it('all three chambers appear once, prevent repeats, and cannot kill the player',()=>{
 const seen=new Set()
 for(const i of [10,13,16]){
  const entry=begin(i,'cel',43)
  expect(visit(entry,0)).toBe(entry)
  const s={...entry,enemy:0,add:0,hp:10}
  seen.add(room(s))
  expect(advance(s)).toBe(s)
  if(room(s)===2)expect(visit(s,0)).toBe(s)
  const chosen=visit(s,1)
  expect(visit(chosen,0)).toBe(chosen)
  expect(advance(chosen).round).toBe(i+1)
 }
 expect(seen.size).toBe(3)
})
it('orders room then draft in lab and ends on 100 in both modes',()=>{
 for(const lab of [true,false]){
  let s=begin(0,'tiger',44,lab)
  if(lab)s=choose(s,draft(s,true)[0].id,true)
  for(let i=0;i<100;i++){
   expect(s.round).toBe(i)
   s={...s,enemy:0,add:0}
   if(room(s)>=0){
    expect(draft(s)).toEqual([])
    s=visit(s,room(s)===0?0:1)
   }
   if(draft(s).length)s=choose(s,draft(s)[0].id)
   s=advance(s)
  }
  expect(s.round).toBe(99)
  expect(draft(s)).toEqual([])
 }
})
it('adds a full cast at the spring without overwriting saved casts or progress',()=>{
 const s={...begin(10,'cel',42),enemy:0,charge:23}
 expect(room(s)).toBe(0)
 expect(advance(visit(s,1))).toMatchObject({round:11,charge:32})
})
