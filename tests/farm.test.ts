import {it,expect} from 'vitest'
import {initial,refill,step,collect,plant,buy,ship,upgrade,craft,used,stat,catchTap,sites,products,value} from '../src/modules/farm'
function run(s:ReturnType<typeof initial>,ticks:number){
 for(let i=0;i<ticks;i++)step(s)
}
it('keeps hungry animals moving and resumes after planting',()=>{
 const s=initial()
 run(s,140)
 const x=s.animals[0].x
 run(s,30)
 expect(s.animals[0].x).not.toBe(x)
 plant(s,45,50,false)
 run(s,150)
 expect(s.drops.some(d=>d.expires>450)).toBe(true)
})
it('grows wheat, collects milk and eggs, mills and bakes a pie',()=>{
 const s=initial()
 expect(buy(s,true)).toBe('')
 const cow=s.animals[2]
 plant(s,cow.x,cow.y,false)
 plant(s,48,50,true);plant(s,60,55,true)
 run(s,110)
 for(const d of [...s.drops]){collect(s,d.id);collect(s,d.id)}
 expect(s.stock.milk).toBe(1)
 plant(s,cow.x,cow.y,false)
 run(s,120)
 for(const d of [...s.drops])collect(s,d.id)
 expect(craft(s,'flour')).toBe('')
 expect(craft(s,'cheese')).toBe('')
 run(s,90);catchTap(s);catchTap(s)
 expect(craft(s,'pie')).toBe('')
 expect(craft(s,'pie')).toBeTruthy()
 run(s,100)
 expect(ship(s,{pie:1})).toBe('')
 expect(ship(s,{pie:1})).toBeTruthy()
 run(s,180)
 expect(s.revenue).toBe(products.pie[1])
})
it('reserves storage, rejects invalid cargo and pays exactly once',()=>{
 const s=initial();s.stock={egg:12}
 expect(used(s)).toBe(12);expect(collect(s,1)).toBeTruthy()
 craft(s,'cake');expect(used(s)).toBe(11)
 collect(s,1);run(s,70);expect(used(s)).toBe(12)
 for(const egg of [-1,.5,5,0])expect(ship(s,{egg})).toBeTruthy()
 expect(ship(s,{egg:2,cake:1})).toBe('')
 run(s,89);expect(s.revenue).toBe(0)
 run(s,100);expect(s.revenue).toBe(value({egg:2,cake:1}))
 expect(s.stock.egg).toBe(9)
})
it('supports two upgrades per building and deterministic runs',()=>{
 const s=initial();s.money=2000
 for(const b of sites){
  const n=stat(s,b)
  expect(upgrade(s,b)).toBe('');expect(upgrade(s,b)).toBe('')
  expect(stat(s,b)).toBeGreaterThan(n);expect(upgrade(s,b)).toBeTruthy()
 }
 const a=initial(),b=initial();run(a,1200);run(b,1200);expect(a).toEqual(b)
})

it('stops overlapping well refills and preserves the timer',()=>{
 const s=initial()
 expect(refill(s)).toBe('')
 run(s,12)
 expect(refill(s)).toBeTruthy()
 expect(s.refill).toBe(28)
 run(s,28)
 expect(refill(s)).toBeTruthy()
})
