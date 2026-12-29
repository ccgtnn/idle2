import {expect,it} from 'vitest'
import {arm,catchTap,initial,step,storeCage,used,ship,craft} from '../src/modules/farm'
function run(s:ReturnType<typeof initial>,ticks:number){
 for(let i=0;i<ticks;i++)step(s)
}
it('charges once and catches exactly one intruder; payment follows delivery',()=>{
 const s=initial()
 arm(s);arm(s);expect(s.money).toBe(52)
 s.tick=299;step(s)
 expect(s.enemy).toBeNull();expect(s.cage?.kind).toBe('fox')
 expect(s.armed).toBe(false)
 storeCage(s);storeCage(s)
 expect(used(s)).toBe(2)
 expect(ship(s,{fox:1})).toBe('')
 expect(ship(s,{fox:1})).toBeTruthy()
 run(s,89);expect(s.revenue).toBe(0)
 run(s,2);expect(s.revenue).toBe(32)
 s.tick=639;step(s);expect(s.enemy?.kind).toBe('bear')
})
it('manual capture takes two or four taps; a cage can escape',()=>{
 for(const taps of [2,4]){
  const s=initial();s.tick=taps===2?299:639;step(s)
  expect(arm(s)).toBeTruthy()
  for(let i=1;i<taps;i++)catchTap(s)
  expect(s.cage).toBeNull();catchTap(s);catchTap(s)
  run(s,179);expect(s.cage).not.toBeNull()
  step(s);storeCage(s);expect(used(s)).toBe(0)
 }
})
it('counts reserved space, keeps a blocked cage and rejects overloaded wagons',()=>{
 const s=initial();s.stock={egg:11}
 craft(s,'cake');s.tick=639;arm(s);step(s)
 expect(used(s)).toBe(10);expect(storeCage(s)).toContain('свободно')
 expect(s.cage?.kind).toBe('bear')
 ship(s,{egg:1});storeCage(s);expect(used(s)).toBe(12)
 expect(ship(s,{bear:1})).toBeTruthy()
 run(s,90);expect(ship(s,{bear:1,egg:2})).toBeTruthy()
 expect(ship(s,{bear:1,egg:1})).toBe('')
 run(s,90);expect(s.revenue).toBe(75)
})
it('an uncaught predator takes produce but never takes another cage',()=>{
 const s=initial();s.money=7;arm(s);expect(s.armed).toBe(false)
 s.stock={egg:1,fox:1};s.tick=299;run(s,91)
 expect(s.stock).toEqual({egg:0,fox:1})
 s.tick=639;run(s,91);expect(s.stock.fox).toBe(1)
})

it('reports the stolen item once and never gives a blocked predator loot',()=>{
 for(const blockedX of [undefined,72]){
  const s=initial()
  s.tick=299
  step(s)
  s.enemy!.blockedX=blockedX
  s.stock.egg=2
  const events:import('../src/modules/farm/events').FarmEvent[]=[]
  for(let i=0;i<91;i++)step(s,events)
  expect(events.filter(e=>e.kind==='escape')).toEqual([{kind:'escape',icon:11,x:blockedX??56,y:55,loot:blockedX?undefined:'egg'}])
  expect(s.stock.egg).toBe(blockedX?2:1)
 }
})
