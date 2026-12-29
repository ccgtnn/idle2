import {it,expect} from 'vitest'
import {initial,moveWorkshop,priority,setMinimum,minimum,bestLoad,ship,craft,advance,encodeSave,decodeSave,setRoute,startContract,contractAuto,shipContract} from '../src/modules/farm'
import {repeatPlan} from '../src/modules/farm/production'
const prefs={wheat:false,muted:true,paused:false}
function shared(){
 const s=initial()
 s.stock={flour:1,egg:1,wheat:1}
 s.levels.oven=1;s.levels.mill=6;s.paths.mill={iv:'b',vii:'b'}
 s.ovenAuto=true;s.millAuto=true;s.last={oven:'bread',mill:'fineFlour'}
 return s
}
it('resolves flour contention in the chosen order and never rewrites paid batches',()=>{
 const a=shared(),b=shared()
 expect(moveWorkshop(b,'mill',-1)).toBe(true)
 advance(a);advance(b)
 expect(a.jobs.oven?.output).toBe('bread')
 expect(a.jobs.mill).toBeUndefined()
 expect(b.jobs.mill?.output).toBe('fineFlour')
 expect(b.jobs.oven).toBeUndefined()
 moveWorkshop(b,'mill',1)
 setMinimum(b,'flour',5)
 advance(b);expect(b.jobs.mill?.output).toBe('fineFlour')
 expect(priority(initial())).toEqual(['oven','mill','dairy'])
})
it('blocks only automatic consumption and allows deliberate manual use',()=>{
 const s=shared()
 setMinimum(s,'flour',1);advance(s)
 expect(s.jobs).toEqual({});expect(repeatPlan(s,'oven')).toBe('Сырьё в резерве')
 expect(craft(s,'bread')).toBe('')
 expect(s.stock.flour).toBe(0)
})
it('protects automatic orders, repeated cargo and maximum load',()=>{
 for(const mode of ['repeat','orders'] as const){
  const s=initial();s.levels.cart=2;s.stock={egg:4}
  setMinimum(s,'egg',2);expect(setRoute(s,mode,{egg:3})).toBe('')
  advance(s);expect(s.trip).toBe(0)
  expect(bestLoad(s)).toEqual({egg:2})
  setMinimum(s,'egg',1);advance(s);expect(s.stock.egg).toBe(1)
  expect(s.cargo).toEqual({egg:3})
 }
 const s=initial();s.stock.egg=2;setMinimum(s,'egg',2)
 expect(ship(s,{egg:2})).toBe('')
})
it('does not spend a reserved item in a guild delivery',()=>{
 const s=initial();s.levels.cart=6;s.completed=[10,10,10]
 s.stock={egg:6,cake:5,bread:8}
 expect(startContract(s,'inn')).toBe('');contractAuto(s,true)
 setMinimum(s,'egg',1);advance(s)
 expect(s.trip).toBe(0)
 expect(shipContract(s)).toBe('')
 expect(s.guild.active?.shipping).toBe(true)
})
it('loads v6 defaults and validates v7 settings atomically',()=>{
 const s=shared(),old=JSON.parse(encodeSave(s,prefs));old.version=6
 expect(decodeSave(JSON.stringify(old)).ok).toBe(true)
 setMinimum(s,'egg',3);moveWorkshop(s,'mill',-1)
 expect(setMinimum(s,'egg',-1)).toBe(false)
 expect(minimum(s,'egg')).toBe(3)
 const raw=JSON.parse(encodeSave(s,prefs))
 expect(raw.version).toBe(7)
 const restored=decodeSave(JSON.stringify(raw))
 expect(restored.ok&&restored.data.farm.automation).toEqual(s.automation)
 for(const patch of [{order:['oven','oven','mill']},{order:[]},{minimum:{egg:100}},{minimum:{milk:1.5}},{minimum:{bad:1}}]){
  const data=structuredClone(raw);Object.assign(data.farm.automation,patch)
  expect(decodeSave(JSON.stringify(data)).ok).toBe(false)
 }
 raw.version=6;expect(decodeSave(JSON.stringify(raw)).ok).toBe(false)
})
