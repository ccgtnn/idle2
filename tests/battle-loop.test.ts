import {expect,it,vi} from 'vitest'
import {Fight,example,setup} from '../src/modules/battle'
import {pulse} from '../src/modules/battle/skills'

const duel=()=>new Fight({...setup(),teams:[example([11]),example([70])]})

it('skips idle targeting but resolves the turret on its firing tick',()=>{
 const f=duel(),a=f.units[0]
 const targets=vi.spyOn(f,'targets')
 f.step()
 expect(targets).not.toHaveBeenCalled()
 f.put(a,a,'turret',100)
 f.t=9
 pulse(f,a)
 expect(targets).not.toHaveBeenCalled()
 f.t=10
 pulse(f,a)
 expect(targets).toHaveBeenCalledTimes(1)
 expect(a.mem.shots).toBe(1)
})

it('keeps a charged ultimate until an enemy can be targeted',()=>{
 const f=duel(),[a,b]=f.units
 a.e=100
 f.put(b,b,'air',2)
 f.step()
 expect([a.e,a.stats.ults]).toEqual([100,0])
 f.step()
 expect(a.stats.firstUlt).toBe(2)
})

it('matches the full HP and incoming damage timelines through 900 ticks',()=>{
 const a=duel().units[0],hp=[a.max],loss=[0]
 for(let t=1;t<=900;t++){
  a.beginTick(t)
  loss[t]=0
  if(t%3!==0){
   a.recordLoss(t,t)
   a.recordLoss(t,2)
   loss[t]=t+2
  }
  for(const n of [40,50] as const){
   const expected=loss.slice(Math.max(0,t-n)).reduce((s,v)=>s+v,0)
   expect(a.recentLoss(t,n)).toBe(expected)
  }
  expect(a.healthFourSecondsAgo(t)).toBe(hp[t-40]??a.max)
  hp[t]=a.hp=t%113
  a.rememberHealth(t)
 }
 expect(a.history.length).toBeLessThanOrEqual(41)
 expect(a.loss.length).toBeLessThanOrEqual(51)
})
