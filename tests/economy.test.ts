import {it,expect} from 'vitest'
import {forecast,stages,weights,periods} from '../src/modules/economy'
it('production does not require a real task',()=>{
 expect(forecast(1,1,0)).toEqual({rate:10,base:240,reward:0,total:240,upgrade:{price:300,after:-60,nextRate:15}})
})
it('weight increases the reward without changing price',()=>{
 expect(forecast(1,30,3)).toMatchObject({base:7200,reward:900,total:8100,upgrade:{price:300,after:7800}})
})
it('max level has no further purchase',()=>{
 expect(forecast(5,365,2)).toMatchObject({total:270100,upgrade:null})
})
it('all previews repeat a fixed day without implicit upgrades',()=>{
 for(const s of stages)for(const w of weights)for(const d of periods){
  const r=forecast(s.level,d,w)
  expect(r.total).toBe(forecast(s.level,1,w).total*d)
  expect(r.upgrade?.price??null).toBe(s.price)
  expect(forecast(s.level,d,w)).toEqual(r)
 }
})
it('rejects unsupported levels, periods and weights',()=>{
 for(const [l,d,w] of [[0,1,1],[6,1,1],[1,0,0],[1,7,1],[1,1,-1],[1,1,4],[1,1,1.5]])
  expect(()=>forecast(l,d,w)).toThrow()
})
it('looks up upgrades by level even when the catalog is reordered',()=>{
 const shuffled=[stages[0],stages[2],stages[1],stages[4],stages[3]]
 for(const {level} of stages)
  expect(forecast(level,1,2,1,shuffled)).toEqual(forecast(level,1,2))
 expect(()=>forecast(1,1,2,1,[stages[0],stages[2]])).toThrow('Отсутствует следующий уровень')
})

import {settle,readLog} from '../src/modules/economy/rewards'
it('two independent tasks pay immediately, replay at higher chapter adds nothing',()=>{
 const task={kind:'task' as const,units:2,id:'demo-1-1'}
 const first=settle([],task,1)
 const second=settle(first.log,{...task,id:'demo-1-2'},1)
 expect(second.log.map(r=>r.amount)).toEqual([20,20])
 const saved=readLog(JSON.stringify(second.log))
 expect(settle(saved,task,10).amount).toBe(0)
 expect(settle(saved,{...task,units:0},1).amount).toBe(0)
 expect(settle(saved,{...task,id:'demo-1-3'},2).amount).toBe(21)
})
it('only pays additional repetitions at the new chapter, separately per exercise',()=>{
 const event={kind:'pushups' as const,id:'training',units:10}
 const first=settle([],event,1)
 const next=settle(first.log,{...event,units:20},2)
 expect(next.amount).toBe(11)
 expect(next.log[1]).toMatchObject({from:10,units:20,chapter:2})
 expect(settle(next.log,{...event,units:15},5).amount).toBe(0)
 expect(settle(next.log,{...event,kind:'abs'},1).amount).toBe(10)
})
it('sleep and strength are independent and cannot be paid twice',()=>{
 for(const kind of ['sleep','strength'] as const){
  const event={id:'day1',kind,units:1}
  const first=settle([],event,1)
  expect(first.amount).toBeGreaterThan(0)
  expect(settle(first.log,event,5).amount).toBe(0)
  expect(settle(first.log,{...event,id:'day2'},5).amount).toBeGreaterThan(first.amount)
 }
})
it('adventure chapter changes direct payouts only',()=>{
 expect(forecast(1,1,2,2)).toMatchObject({base:240,reward:21,rate:10})
 expect(forecast(5,1,2,2)).toMatchObject({base:720,reward:21,rate:30})
 expect(()=>forecast(1,1,2,0)).toThrow()
})

it('adding repetitions individually pays the same as a full set',()=>{
 const event={id:'demo-1-abs',kind:'abs' as const,units:10}
 let result=settle([],{...event,units:1},2)
 for(let units=2;units<=10;units++)result=settle(result.log,{...event,units},2)
 expect(result.log.reduce((n,r)=>n+r.amount,0)).toBe(settle([],event,2).amount)
 expect(()=>readLog(JSON.stringify([...result.log,result.log[0]]))).toThrow()
})
