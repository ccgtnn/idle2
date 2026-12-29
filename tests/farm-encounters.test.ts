import {describe,it,expect} from 'vitest'
import {initial,step,encounterDelay,encounterPeriod,encounterDuration,encounterChoices,chooseEncounter,skipEncounter,craft,stat,used,ship,arm,type Farm} from '../src/modules/farm'
import {advanceEncounter} from '../src/modules/farm/encounters'
import {visit,guardDuration} from '../src/modules/farm/traps'
const run=(s:Farm,n:number)=>{for(let i=0;i<n;i++)step(s)}
const visitAt=(s:Farm,index:number)=>{
 s.tick=encounterDelay+index*encounterPeriod
 advanceEncounter(s)
 return s.encounter.active!.id
}
describe('optional farm encounters',()=>{
 it('cycles predictably and independently from choices, weather and time in other modules',()=>{
  const s=initial(),other=initial()
  run(s,encounterDelay-1);expect(s.encounter.active).toBeNull()
  run(s,1);expect(s.encounter.active).toEqual({id:1,kind:'trader',end:encounterDelay+encounterDuration})
  run(other,encounterDelay)
  expect(s).toEqual(other)
  skipEncounter(other,1)
  const money=s.money
  run(s,encounterDuration);run(other,encounterDuration)
  expect(s.encounter.active).toBeNull()
  expect(s.money).toBe(money)
  expect(s).toEqual(other)
  for(const [i,kind] of ['gardener','ranger','cook','trader'].entries()){
   run(s,i===0?encounterPeriod-encounterDuration:encounterPeriod)
   expect(s.encounter.active?.kind).toBe(kind)
   expect(s.encounter.active?.id).toBe(i+2)
  }
 })
 it('charges only once for a selected offer, cannot accept stale IDs or invalid choices, and never records a sale',()=>{
  const s=initial();const id=visitAt(s,0)
  const before=structuredClone(s)
  expect(chooseEncounter(s,id+1,0)).not.toBe('')
  expect(chooseEncounter(s,id,2)).not.toBe('')
  expect(chooseEncounter(s,id,-1)).not.toBe('')
  expect(chooseEncounter(s,id,0.5)).not.toBe('')
  expect(s).toEqual(before)
  expect(chooseEncounter(s,id,0)).toBe('')
  expect(s.stock).toEqual({wheat:3})
  expect(s.money).toBe(42)
  expect(s.revenue).toBe(0);expect(s.crafted).toEqual({});expect(s.sold).toEqual({})
  expect(s.encounter.active).toBeNull()
  expect(chooseEncounter(s,id,1)).not.toBe('')
  expect(s.money).toBe(42);expect(s.stock.egg).toBeUndefined()
  expect(ship(s,{wheat:3})).toBe('')
  run(s,90);expect(s.revenue).toBe(24)
 })
 it('checks money and reserved capacity at execution; failed choices change nothing',()=>{
  const s=initial();const id=visitAt(s,0)
  s.stock={egg:4,wheat:8}
  expect(craft(s,'cake')).toBe('')
  expect(used(s)).toBe(11)
  expect(encounterChoices(s)[0].error).toBe('Недостаточно места на складе')
  let snapshot=structuredClone(s)
  expect(chooseEncounter(s,id,0)).not.toBe('')
  expect(s).toEqual(snapshot)
  s.stock.wheat=5;s.money=13
  expect(encounterChoices(s)[1].error).toBe('Не хватает 1 мон.')
  snapshot=structuredClone(s)
  expect(chooseEncounter(s,id,1)).not.toBe('')
  expect(s).toEqual(snapshot)
  s.money=14;expect(chooseEncounter(s,id,1)).toBe('')
  expect(s.money).toBe(0);expect(used(s)).toBeLessThanOrEqual(stat(s,'store'))
 })
 it('rejects at the exact expiry and skips without payment or changes to other systems',()=>{
  const s=initial(),id=visitAt(s,0)
  s.tick=s.encounter.active!.end
  const snapshot=structuredClone(s)
  expect(encounterChoices(s)).toEqual([])
  expect(chooseEncounter(s,id,0)).not.toBe('')
  expect(skipEncounter(s,id)).toBe(false)
  expect(s).toEqual(snapshot)
  advanceEncounter(s);expect(s.encounter.active).toBeNull()
  const other=visitAt(s,1)
  expect(skipEncounter(s,id)).toBe(false)
  expect(skipEncounter(s,other)).toBe(true)
  expect(skipEncounter(s,other)).toBe(false)
  expect(s.money).toBe(60)
  expect(initial().encounter).toEqual({serial:0,next:encounterDelay,active:null})
 })
 it('garden choices fill only to capacity or speed existing crops and preserve normal harvest',()=>{
  const s=initial()
  skipEncounter(s,visitAt(s,0));const id=visitAt(s,1)
  s.water=5;expect(chooseEncounter(s,id,0)).toBe('')
  expect(s.water).toBe(6);expect(s.money).toBe(60)
  const t=initial();skipEncounter(t,visitAt(t,0));const second=visitAt(t,1)
  t.water=2;t.refill=20;expect(encounterChoices(t)[0].error).toBe('Колодец уже наполняется')
  expect(chooseEncounter(t,second,0)).not.toBe('')
  t.wheat=[{id:100,x:50,y:50,ready:t.tick+55,grow:80},{id:101,x:55,y:50,ready:t.tick+20,grow:80},{id:102,x:60,y:50,ready:t.tick+8,grow:80}]
  expect(chooseEncounter(t,second,1)).toBe('')
  expect(t.money).toBe(56)
  expect(t.wheat.map(p=>p.ready-t.tick)).toEqual([15,1,8])
  run(t,15)
  expect(t.wheat).toEqual([])
  expect(t.drops.filter(d=>d.item==='wheat').length).toBe(3)
 })
 it('discounts the regular trap with no duplicate or bypass then lets normal capture work',()=>{
  const s=initial();skipEncounter(s,visitAt(s,0));skipEncounter(s,visitAt(s,1));const id=visitAt(s,2)
  s.enemy={kind:'fox',hp:2,end:s.tick+50,icon:11}
  expect(chooseEncounter(s,id,0)).not.toBe('')
  s.enemy=null;s.armed=true
  expect(chooseEncounter(s,id,0)).not.toBe('')
  s.armed=false
  expect(chooseEncounter(s,id,0)).toBe('')
  expect(s.money).toBe(56);expect(s.armed).toBe(true)
  s.tick=1660;expect(visit(s)).toContain('Забери клетку')
  expect(s.cage?.kind).toBe('fox')
  expect(s.armed).toBe(false)
  expect(arm(s)).toContain('следующего зверя')
  expect(s.money).toBe(48)
 })
 it('protects supplies during the watch, allows normal catches, and expires precisely',()=>{
  const s=initial();skipEncounter(s,visitAt(s,0));skipEncounter(s,visitAt(s,1));const id=visitAt(s,2)
  s.levels.store=2
  expect(chooseEncounter(s,id,1)).not.toBe('')
  s.levels.store=0
  const now=s.tick
  expect(chooseEncounter(s,id,1)).toBe('')
  expect(s.money).toBe(55);expect(s.guardUntil).toBe(now+guardDuration)
  const attack=()=>{
   s.enemy={kind:'fox',hp:2,end:s.tick,icon:11}
   return visit(s)
  }
  s.stock={egg:3}
  expect(attack()).toContain('Охрана')
  expect(s.stock.egg).toBe(3)
  s.tick=now+guardDuration-1;expect(attack()).toContain('Охрана')
  s.tick=now+guardDuration;expect(attack()).toContain('унёс товар')
  expect(s.stock.egg).toBe(2)
 })
 it('cook exchanges raw stock instantly without pretending it was our own production',()=>{
  const s=initial()
  for(let i=0;i<3;i++)skipEncounter(s,visitAt(s,i))
  const id=visitAt(s,3)
  s.stock={egg:1,flour:1}
  expect(encounterChoices(s)[0].error).toBe('Не хватает товаров')
  expect(chooseEncounter(s,id,1)).toBe('')
  expect(s.stock).toEqual({egg:0,flour:0,bread:1})
  expect(s.money).toBe(60);expect(s.crafted).toEqual({});expect(s.jobs).toEqual({})
  expect(used(s)).toBe(1)
 })
})
