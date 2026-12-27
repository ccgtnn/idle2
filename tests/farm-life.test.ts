import {expect,it} from 'vitest'
import {initial,plant,step,buy,collect} from '../src/modules/farm'
import {lane} from '../src/modules/farm/paths'
import {crossed} from '../src/modules/farm/sweep'

it('orders all crossed drops along a fast stroke, including the reverse direction',()=>{
 const s=initial()
 s.drops=[30,80,50,15].map(x=>({x,y:50,id:x,expires:220,item:'egg'}))
 const a={x:75,y:400},b={x:330,y:400}
 expect(crossed(s.drops,a,b,360,800)).toEqual([15,30,50,80])
 expect(crossed(s.drops,b,a,360,800)).toEqual([80,50,30,15])
 expect(crossed(s.drops,a,a,360,800)).toEqual([15])
 expect(crossed(s.drops,{x:0,y:100},{x:360,y:100},360,800)).toEqual([])
})
it('stops at available storage and cannot duplicate a pickup on the return stroke',()=>{
 const s=initial()
 s.drops=[30,50,70].map(x=>({x,y:50,id:x,expires:220,item:'milk'}))
 s.stock.egg=10
 const a={x:20,y:320},b={x:340,y:320}
 for(const id of crossed(s.drops,a,b,360,640))collect(s,id)
 for(const id of crossed(s.drops,b,a,360,640))collect(s,id)
 expect(s.stock.milk).toBe(2)
 expect(s.drops.map(d=>d.id)).toEqual([70])
 expect(s.water).toBe(5)
})
it('keeps the herd out of buildings while feeding and fleeing',()=>{
 const s=initial();s.money=500
 for(let i=0;i<5;i++)buy(s,i%2===0)
 for(let t=0;t<1000;t++){
  if(t%65===0){s.water=5;plant(s,40,58,false)}
  step(s)
  for(const a of s.animals){
   const {left,right}=lane(a.y)
   if(a.x<left||a.x>right)throw Error('Animal outside the lane')
  }
 }
 expect(plant(s,8,34,false)).toBeTruthy()
})
it('uses the new feeding frames without changing production time',()=>{
 const s=initial()
 s.grass=[];s.drops=[];s.animals.length=1
 const a=s.animals[0]
 plant(s,a.x,a.y,false)
 const frames=new Set<number>()
 for(let n=0;n<60;n++){step(s);frames.add(a.frame)}
 expect([...frames]).toEqual(expect.arrayContaining([77,78,79,80]))
 expect(s.drops).toHaveLength(0)
 step(s);expect(s.drops).toHaveLength(1)
})
it('lands products away from the producer and keeps water on rejected planting',()=>{
 const s=initial()
 s.animals.length=1;s.drops=[];s.grass=[]
 const a=s.animals[0]
 a.satiety=1
 expect(plant(s,10,35,false)).toBeTruthy()
 expect(s.water).toBe(5)
 step(s)
 const d=s.drops[0]
 expect(Math.hypot(a.x-d.x,(a.y-d.y)*1.8)).toBeGreaterThan(10)
})
