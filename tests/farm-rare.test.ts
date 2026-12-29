import {it,expect} from 'vitest'
import {initial,adopt,step,plant,cycle,collect,ship,bestLoad,used} from '../src/modules/farm'
it('adds a bonus without replacing the tenth ordinary product and pays only on return',()=>{
 for(const cow of [true,false]){
  const s=initial()
  s.animals.length=1;s.drops=[];s.grass=[];s.harvest=9
  const a=s.animals[0];a.cow=cow
  plant(s,a.x,a.y,false)
  for(let i=0;i<=cycle(cow);i++)step(s)
  const rare=cow?'nectar':'twins'
  expect(s.drops.map(d=>d.item)).toEqual([cow?'milk':'egg',rare])
  const id=s.drops[1].id
  s.stock.egg=12
  expect(collect(s,id)).toBeTruthy()
  s.stock.egg=0
  collect(s,id);collect(s,id)
  expect(used(s)).toBe(1)
  expect(bestLoad(s)[rare]).toBe(1)
  expect(ship(s,{[rare]:1})).toBe('')
  expect(s.revenue).toBe(0)
  for(let i=0;i<91;i++)step(s)
  expect(s.revenue).toBe(cow?40:20)
 }
})
it('counts a wheat harvest once and lets the cat collect the extra ear',()=>{
 const s=initial()
 s.drops=[];s.animals=[];s.levels.well=2;s.water=12
 adopt(s,'cat')
 for(let i=0;i<10;i++)plant(s,30+i*4,55,true)
 for(let i=0;i<80;i++)step(s)
 expect(s.harvest).toBe(10)
 expect(s.drops.filter(d=>d.item==='amber')).toHaveLength(1)
 for(let i=0;i<220;i++)step(s)
 expect(s.stock.wheat).toBe(10)
 expect(s.stock.amber).toBe(1)
})
