import {it,expect} from 'vitest'
import {forecast,stages,weights,periods} from '../src/modules/economy'
it('production does not require a real task',()=>{
 expect(forecast(1,1,0)).toEqual({rate:10,base:240,reward:0,total:240,upgrade:{price:300,after:-60,nextRate:15}})
})
it('weight increases the reward without changing price',()=>{
 expect(forecast(1,30,3)).toMatchObject({base:7200,reward:900,total:8100,upgrade:{price:300,after:7800}})
})
it('max level has no further purchase',()=>{
 expect(forecast(5,365,2)).toMatchObject({total:284700,upgrade:null})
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
  expect(forecast(level,1,2,shuffled)).toEqual(forecast(level,1,2))
 expect(()=>forecast(1,1,2,[stages[0],stages[2]])).toThrow('Отсутствует следующий уровень')
})
