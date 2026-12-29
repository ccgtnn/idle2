import {describe,it,expect} from 'vitest'
import {advance,craft,initial,planRecipe,recipes,refill,setOvenAuto,setRoute,ship,stat,untilPerk,upgrade,used,type Farm} from '../src/modules/farm'
import {visit} from '../src/modules/farm/traps'
const run=(s:Farm,n:number)=>{for(let i=0;i<n;i++)advance(s)}
const rich=()=>{const s=initial();s.money=999;return s}
describe('building specializations',()=>{
 it('refills at the proper thresholds without taking over manual watering or rain',()=>{
  const s=rich()
  s.water=0;advance(s);expect(s.refill).toBe(0)
  upgrade(s,'well');advance(s);expect(s.refill).toBe(40)
  run(s,40);expect(s.water).toBe(9)
  s.water=2;advance(s);expect(s.refill).toBe(0)
  upgrade(s,'well');s.season.active='rain';advance(s);expect(s.refill).toBe(0)
  s.season.active=null;advance(s);expect(s.refill).toBe(40)
  run(s,40);expect(s.water).toBe(12)
  s.water=8;expect(refill(s)).toBe('')
 })
 it('protects only the advertised goods and preserves the dog behavior',()=>{
  const s=rich()
  function attack(blockedX?:number){
   s.tick=1;s.enemy={kind:'fox',icon:11,hp:2,end:1,blockedX}
   return visit(s)
  }
  s.stock={cheese:1,twins:1}
  expect(attack()).toBe('Хищник унёс товар')
  expect(s.stock.cheese).toBe(0)
  upgrade(s,'store');s.stock={egg:1,cheese:1,twins:1,nectar:1}
  expect(attack()).toBe('Хищник унёс товар')
  expect(s.stock.egg).toBe(0)
  expect(attack()).toBe('Склад защитил запасы')
  expect(s.stock.cheese).toBe(1)
  expect(s.stock.twins).toBe(1)
  upgrade(s,'store');s.stock.egg=1
  expect(attack()).toBe('Склад защитил запасы')
  expect(s.stock.egg).toBe(1)
  expect(attack(70)).toBe('Собака прогнала хищника')
 })
 it('discounts only successful upgraded mill batches, resets cadence on upgrade',()=>{
  const s=rich();upgrade(s,'mill');s.stock={wheat:5}
  expect(untilPerk(s,'mill')).toBe(3)
  expect(craft(s,'flour')).toBe('');expect(craft(s,'flour')).toBe('')
  expect(planRecipe(s,recipes.flour)).toEqual({cost:{wheat:1},qty:1,bonus:true,ready:true})
  s.stock.wheat=0
  expect(craft(s,'flour')).not.toBe('');expect(untilPerk(s,'mill')).toBe(1)
  s.stock.wheat=1;expect(craft(s,'flour')).toBe('')
  expect(s.stock.wheat).toBe(0);expect(untilPerk(s,'mill')).toBe(3)
  expect(craft(s,'flour')).not.toBe('');expect(untilPerk(s,'mill')).toBe(3)
  upgrade(s,'mill');expect(untilPerk(s,'mill')).toBe(2)
  run(s,120);expect(s.stock.flour).toBe(3)
  s.stock.wheat=3;expect(craft(s,'flour')).toBe('');expect(craft(s,'flour')).toBe('')
  expect(s.stock.wheat).toBe(0)
 })
 it('reserves double output on acceptance and preserves it through queueing and upgrade',()=>{
  const s=rich();upgrade(s,'dairy');s.stock={milk:8}
  for(let i=0;i<3;i++)expect(craft(s,'cheese')).toBe('')
  expect(untilPerk(s,'dairy')).toBe(1)
  expect(craft(s,'cheese')).not.toBe('')
  run(s,60)
  expect(craft(s,'cheese')).toBe('')
  expect(s.waiting.dairy?.at(-1)).toEqual({item:'cheese',qty:2})
  expect(s.stock.milk).toBe(0)
  expect(used(s)).toBe(5)
  s.stock.egg=7;expect(used(s)).toBe(stat(s,'store'))
  upgrade(s,'dairy');expect(untilPerk(s,'dairy')).toBe(3)
  run(s,150)
  expect(s.stock.cheese).toBe(5)
  expect(s.crafted.cheese).toBe(5)
  expect(used(s)).toBe(12)
  run(s,100);expect(s.stock.cheese).toBe(5)
  s.stock={milk:6}
  for(let i=0;i<3;i++)expect(craft(s,'cheese')).toBe('')
  run(s,150)
  expect(s.stock.cheese).toBe(4)
  expect(s.crafted.cheese).toBe(9)
 })
 it('requires consent for baking repeats and completes accepted batches after stop',()=>{
  const s=rich();s.stock={egg:8}
  expect(setOvenAuto(s,true)).not.toBe('')
  upgrade(s,'oven')
  expect(setOvenAuto(s,true)).not.toBe('')
  expect(craft(s,'cake')).toBe('')
  expect(s.ovenAuto).toBe(false)
  expect(setOvenAuto(s,true)).toBe('')
  advance(s);expect(s.waiting.oven).toBeUndefined()
  run(s,46)
  expect(s.crafted.cake).toBe(1);expect(s.jobs.oven?.output).toBe('cake')
  expect(s.stock.egg).toBe(4)
  upgrade(s,'oven');advance(s)
  expect(s.waiting.oven).toEqual([{item:'cake',qty:1}]);expect(s.stock.egg).toBe(2)
  advance(s);expect(s.waiting.oven?.length).toBe(1)
  expect(setOvenAuto(s,false)).toBe('')
  run(s,100);expect(s.crafted.cake).toBe(3);expect(s.stock.egg).toBe(2);expect(s.jobs.oven).toBeUndefined()
 })
 it('runs exact selected cargo, with a return delay and no cancellation or fallback',()=>{
  const s=rich();s.stock={egg:4,pie:1}
  const cargo={egg:2}
  expect(setRoute(s,'repeat',cargo)).not.toBe('')
  upgrade(s,'cart')
  expect(setRoute(s,'orders')).not.toBe('')
  expect(setRoute(s,'repeat',cargo)).toBe('')
  cargo.egg=3
  advance(s);expect(s.cargo).toEqual({egg:2});expect(s.stock.pie).toBe(1)
  run(s,90);expect(s.trip).toBe(0);expect(s.revenue).toBe(20);expect(s.trips).toBe(1)
  run(s,9);expect(s.trip).toBe(0)
  advance(s);expect(s.cargo).toEqual({egg:2});expect(s.trip).toBe(90)
  expect(setRoute(s,'off')).toBe('')
  run(s,110);expect(s.revenue).toBe(40);expect(s.trips).toBe(2);expect(s.stock.pie).toBe(1)
  s.stock.egg=1
  expect(setRoute(s,'repeat',{egg:2})).not.toBe('')
  expect(ship(s,{pie:1})).toBe('')
 })
 it('auto orders choose highest payable order and never sell unrelated items',()=>{
  const s=rich();upgrade(s,'cart');upgrade(s,'cart')
  s.stock={egg:4,cake:1,cheese:1,twins:1}
  expect(setRoute(s,'orders')).toBe('')
  advance(s)
  expect(s.cargo).toEqual({cheese:1});expect(s.payment).toBe(73)
  run(s,100);expect(s.completed).toEqual([0,0,1])
  expect(s.cargo).toEqual({cake:1,egg:1});expect(s.payment).toBe(54)
  run(s,100);expect(s.completed).toEqual([0,1,1])
  expect(s.cargo).toEqual({egg:3})
  run(s,110);expect(s.completed).toEqual([1,1,1]);expect(s.trip).toBe(0)
  expect(s.stock.twins).toBe(1);expect(s.trips).toBe(3);expect(s.revenue).toBe(162)
 })
})
