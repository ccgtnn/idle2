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
it('introduces a single queen in the final wave, summons escorts and changes tactics at half health',()=>{
 expect(waves.flat().filter(k=>k===6)).toHaveLength(1)
 const b=start(team)
 b.wave=waves.length-1
 launch(b)
 for(let i=0;i<150;i++)step(b)
 const queen=b.enemies.find(e=>e.brood)!
 expect(queen.brood?.children).toBe(3)
 expect(new Set(b.enemies.map(e=>e.id)).size).toBe(b.enemies.length)
 queen.hp=queen.max/2
 for(let i=0;i<48;i++)step(b)
 expect(queen.brood?.rage).toBe(true)
 const d=queen.d
 for(let i=0;i<33;i++)step(b)
 expect(queen.d).toBe(d)
 step(b)
 expect(queen.d-d).toBeCloseTo(13)
 expect(queen.brood?.children).toBe(3)
 queen.d=end-1
 step(b)
 expect(b.phase).toBe('lost')
 expect(b.lives).toBe(0)
})
it('can beat the final region with summoned skills and no trial artillery',()=>{
 const ids=[5,2,3,5,0,0,2,1,3,1]
 const b=start(team.filter(h=>h.skill!==4).map(h=>({...h,copies:3})),96)
 for(let w=0;w<waves.length&&b.phase==='ready';w++){
  ids.forEach((k,i)=>place(b,i,String(k)))
  ids.forEach((_,i)=>upgrade(b,i))
  launch(b)
  for(let i=0;i<2000&&b.phase==='fight';i++)step(b)
 }
 expect(b.phase).toBe('won')
 expect(()=>start(team,97)).toThrow()
})

it('quick battle shows nonfatal hits and clears the starting wave',()=>{
 for(const stage of [1,96]){
  const b=start(team,stage)
  place(b,0,'0');place(b,1,'1');place(b,2,'1')
  expect(b.gold).toBe(5)
  launch(b)
  let tinted=false
  for(let i=0;i<550&&b.phase==='fight';i++){
   step(b)
   if(b.fx.some(f=>!f.kill&&f.ticks===10))tinted=true
  }
  expect(tinted).toBe(true)
  expect(b.phase).toBe('ready')
  expect(b.lives).toBe(20)
 }
})

import {saveClassic,resumeClassic} from '../src/modules/defense'
it('restores the classic battle without embedding heroine art',()=>{
 const hero={id:'a',name:'Мира',stars:3,copies:1,skill:0,image:'opaque-portrait'}
 const b=start([hero],12)
 place(b,0,hero.id);launch(b)
 for(let i=0;i<80;i++)step(b)
 const raw=saveClassic(b,12)
 expect(raw).not.toContain(hero.image)
 const r=resumeClassic(raw,[hero],12)
 expect(r).toEqual(b)
 for(let i=0;i<90;i++){step(b);step(r)}
 expect(r).toEqual(b)
 expect(()=>resumeClassic(raw,[],12)).toThrow()
})

import {statusColors} from '../src/apps/game/defense/swarm'
it('distinguishes simultaneous statuses and expired cold on the canvas',()=>{
 const b=start([]);const bug={...onRoad(0),k:0,id:1,hp:20,max:20,d:0,slow:0,stop:0,venom:20,fire:15,frostEnd:500,curse:10}
 expect(new Set(statusColors(bug,499)).size).toBe(4)
 expect(statusColors({...bug,venom:0,fire:0,curse:0},500)).toEqual([])
 expect(b.enemies).toEqual([])
})
