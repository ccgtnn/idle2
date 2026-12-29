import {it,expect} from 'vitest'
import {initial,step,upgrade,upgradeCost,bestLoad,ship,quote,slots,stat,sites,products,value,recipes} from '../src/modules/farm'

it('plans two foxes instead of a bear and wheat without spending or double selling',()=>{
 const s=initial();s.stock={fox:2,bear:1,wheat:1}
 const before=structuredClone(s),b=bestLoad(s)
 expect(b).toEqual({fox:2})
 expect(s).toEqual(before)
 expect(ship(s,b)).toBe('')
 expect(bestLoad(s)).toEqual({})
 expect(ship(s,b)).toBeTruthy()
 for(let i=0;i<91;i++)step(s)
 expect(s.revenue).toBe(64)
})
it('respects the fair and all three cart sizes',()=>{
 const s=initial();s.stock={egg:10,fox:2};s.money=300
 expect(bestLoad(s)).toEqual({fox:2})
 s.season.active='fair'
 for(let i=0;i<3;i++){
  const load=bestLoad(s)
  expect(slots(load)).toBe(stat(s,'cart'))
  expect(quote(s.season,load)).toBe(stat(s,'cart')*20)
  upgrade(s,'cart')
 }
})
it('prices upgrades consistently and never charges an unsuccessful purchase',()=>{
 for(const b of sites){
  const s=initial()
  for(let i=0;i<2;i++){
   s.money=upgradeCost(b,i)-1
   expect(upgrade(s,b)).toBeTruthy()
   s.money++
   expect(upgrade(s,b)).toBe('')
   expect(s.money).toBe(0)
  }
 }
})
it('makes bread more profitable per oven second than a cupcake outside the fair',()=>{
 const margin=(key:string)=>(products[recipes[key].output][1]-value(recipes[key].cost))/recipes[key].seconds
 expect(margin('bread')).toBeGreaterThan(margin('cake'))
 expect(margin('pie')).toBeGreaterThan(margin('bread'))
})
it('eats nearby fresh grass before walking to a distant patch',()=>{
 const s=initial(),a=s.animals[0];s.animals.length=1
 s.grass=[{id:2,x:80,y:30},{id:3,x:a.x,y:a.y}]
 step(s)
 expect(a.satiety).toBe(120)
 expect(s.grass.map(g=>g.id)).toEqual([2])
})
it('gives a starving animal priority over a closer healthy neighbour',()=>{
 const s=initial(true),[a,b]=s.animals
 a.hunger=300;s.grass=[{id:3,x:b.x,y:b.y}]
 step(s)
 expect(a.food?.id).toBe(3)
 expect(b.satiety).toBe(0)
 for(let i=0;i<55;i++)step(s)
 expect(a.satiety).toBeGreaterThan(0)
})

it('matches exhaustive cart prices for mixed cage sizes and keeps earlier goods on ties',()=>{
 const s=initial()
 for(const event of [null,'fair'] as const){
  s.season.active=event
  for(const level of [0,1,2,4,9]){
   s.levels.cart=level
   const limit=stat(s,'cart')
   expect(limit).toBeLessThan(256)
   s.stock={egg:5,fox:3,bear:3,wheat:4}
   let maximum=0
   for(let egg=0;egg<=5;egg++)for(let fox=0;fox<=3;fox++)
    for(let bear=0;bear<=3;bear++)for(let wheat=0;wheat<=4;wheat++){
     if(egg+2*fox+3*bear+wheat>limit)continue
     maximum=Math.max(maximum,egg*(event?20:10)+fox*32+bear*55+wheat*8)
    }
   const load=bestLoad(s)
   expect(slots(load)).toBeLessThanOrEqual(limit)
   expect(quote(s.season,load)).toBe(maximum)
  }
 }
 s.levels.cart=0
 s.stock={egg:4,twins:4}
 expect(bestLoad(s)).toEqual({egg:4})
})
