import {it,expect} from 'vitest'
import {start,place,upgrade,sell,step,launch,waves,pads,onRoad,end} from '../src/modules/defense'
const team=[0,1,2,3,4,5].map(skill=>({id:String(skill),skill,stars:3,copies:skill<2?2:1,name:'hero'}))
it('guards placement, copies, gold, refunds and star cap',()=>{
 const b=start(team)
 for(const i of [0,0,1,2])place(b,i,'1')
 expect(b.gold).toBe(90)
 expect(b.units[2]).toBeNull()
 place(b,3,'4')
 expect(b.units[3]).toBeNull()
 sell(b,1);sell(b,1)
 expect(b.gold).toBe(131)
 b.gold=300
 for(let i=0;i<5;i++)upgrade(b,0)
 expect(b.units[0]?.level).toBe(3)
 expect(b.gold).toBe(168)
 place(b,1,'1')
 expect(b.units[1]?.level).toBe(1)
})
it('keeps positions off the road',()=>{
 for(let d=0;d<end;d+=10){
  const p=onRoad(d)
  for(const t of pads)if(Math.hypot(t.x-p.x,t.y-p.y)<130)throw Error(JSON.stringify(t))
 }
})
function campaign(ids:number[]){
 const b=start(team)
 for(let w=0;w<waves.length&&b.phase==='ready';w++){
  ids.forEach((k,i)=>place(b,i,String(k)))
  ids.forEach((_,i)=>upgrade(b,i))
  launch(b);launch(b)
  expect(b.wave).toBe(w+1)
  for(let i=0;i<2000&&b.phase==='fight';i++)step(b)
 }
 return [b.phase,b.wave,b.gold,b.lives]
}
it('wins deterministically with all skills and loses without defenders',()=>{
 const ids=[0,1,2,3,4,5,0,1]
 const result=campaign(ids)
 expect(result[0]).toBe('won')
 expect(campaign(ids)).toEqual(result)
 expect(campaign([])[0]).toBe('lost')
})
