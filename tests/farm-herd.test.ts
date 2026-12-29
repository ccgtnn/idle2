import {expect,it} from 'vitest'
import {initial,step,plant,starvation,cycle,buy,catchTap} from '../src/modules/farm'
import {distance} from '../src/modules/farm/herd'
function solo(campaign=false){
 const s=initial(campaign)
 s.animals.length=1;s.drops=[];s.grass=[]
 return s
}
it('uses exactly one ration for two products then stops',()=>{
 for(const cow of [true,false]){
  const s=solo(),a=s.animals[0];a.cow=cow
  plant(s,a.x,a.y,false);step(s)
  expect(a.mood).toBe('eat')
  for(let i=0;i<cycle(cow)*2;i++)step(s)
  expect(s.drops.map(d=>d.item)).toEqual(cow?['milk','milk']:['egg','egg'])
  for(let i=0;i<starvation+300;i++)step(s)
  expect(s.drops).toHaveLength(0);expect(s.animals).toHaveLength(1)
 }
})
it('only a trial can lose animals and feeding on the last tick saves them',()=>{
 const s=solo(true)
 for(let i=1;i<starvation;i++)step(s)
 expect(s.animals).toHaveLength(1)
 const saved=structuredClone(s),a=saved.animals[0]
 plant(saved,a.x,a.y,false);step(saved);expect(a.hunger).toBe(0)
 expect(saved.animals).toHaveLength(1)
 step(s);expect(s.animals).toHaveLength(0)
})
it('nearby threats interrupt feeding, then animals resume',()=>{
 const s=solo(),a=s.animals[0]
 a.x=77;a.y=55;s.tick=299
 plant(s,a.x,a.y,false);step(s)
 expect(a.mood).toBe('flee');expect(a.x).toBeLessThan(77)
 catchTap(s);catchTap(s);step(s);expect(a.mood).toBe('eat')
})
it('seven animals stay apart during a crowded feeding and attacks',()=>{
 const s=initial();s.money=600
 for(let i=0;i<5;i++)buy(s,true)
 let min=Infinity
 for(let t=0;t<900;t++){
  if(t%40===0){s.water=6;plant(s,50,50,false)}
  step(s)
  for(const [i,a] of s.animals.entries())for(const b of s.animals.slice(i+1))
   min=Math.min(min,distance(a,b)-(a.cow?9:6.5)-(b.cow?9:6.5))
 }
 expect(min).toBeGreaterThan(-.25)
})

it('leaves room for the larger sprites in a small herd while grazing',()=>{
 const s=initial()
 buy(s,true)
 for(let t=0;t<200;t++){
  step(s)
  for(const [i,a] of s.animals.entries())for(const b of s.animals.slice(i+1))
   expect(distance(a,b)).toBeGreaterThan((a.cow?9:6.5)+(b.cow?9:6.5)+5.8)
 }
})
