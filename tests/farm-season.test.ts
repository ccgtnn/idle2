import {expect,it} from 'vitest'
import {initial,plant,step,ship,craft,claimEgg,quote} from '../src/modules/farm'
import {forecast,season} from '../src/modules/farm/season'
it('starts with rain and draws each event once per repeatable cycle',()=>{
 const draw=(seed:number)=>{
  const f=season();f.seed=seed
  return Array.from({length:5},()=>{forecast(f,f.next);return [f.active,f.next]})
 }
 const a=draw(35)
 expect(a[0][0]).toBe('rain');expect(new Set(a.map(v=>v[0])).size).toBe(5)
 expect(draw(35)).toEqual(a);expect(draw(98765)).not.toEqual(a)
})
it('rain allows free sowing with an empty well, for exactly 160 ticks',()=>{
 const s=initial();s.tick=149;s.water=0
 expect(plant(s,50,50,false)).toBeTruthy();step(s)
 expect(plant(s,50,50,false)).toBe('');expect(s.water).toBe(0)
 s.tick=309;step(s);expect(plant(s,50,50,true)).toBeTruthy()
})
it('locks the growth and milling bonuses at start',()=>{
 const s=initial();s.season.active='sun';s.season.until=1
 plant(s,50,55,true);step(s);plant(s,50,60,true)
 expect(s.wheat.map(w=>w.grow)).toEqual([40,80])
 s.season.active='wind';s.season.until=2;s.stock.wheat=2
 craft(s,'flour');step(s)
 expect(s.jobs.mill?.ticks).toBe(29)
 for(let i=0;i<29;i++)step(s)
 expect(s.stock.flour).toBe(1)
})
it('locks the fair price until the cart returns and pays once',()=>{
 const s=initial();s.season.active='fair';s.season.until=1
 s.stock={egg:2,milk:1}
 expect(quote(s.season,s.stock)).toBe(62)
 ship(s,{...s.stock});step(s)
 expect(quote(s.season,s.cargo)).toBe(42)
 for(let i=0;i<100;i++)step(s)
 expect(s.revenue).toBe(62);expect(s.payment).toBe(0)
})
it('golden egg can be claimed once, never after expiry or as order revenue',()=>{
 const s=initial();s.season.bag=['gold'];s.tick=149;step(s)
 const late=structuredClone(s)
 expect(claimEgg(s)).toBe(true);expect(claimEgg(s)).toBe(false)
 expect(s.money).toBe(75);expect(s.revenue).toBe(0)
 late.tick=309;step(late);expect(claimEgg(late)).toBe(false)
})
