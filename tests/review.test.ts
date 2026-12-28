import {expect,test} from 'vitest'
import {ExpeditionFight,review} from '../src/apps/game/expedition/review'
import {chapterCount,chapterSize} from '../src/apps/progress/campaign'
import {challenge} from '../src/apps/game/expedition/river'
import {example,setup,simulate,type Input} from '../src/modules/battle'

function finish(input:Input){
  const fight=new ExpeditionFight(input)
  while(fight.outcome==='playing')fight.step()
  return fight
}

const chapters=Array.from({length:chapterCount},(_,i)=>i+1)
test.each(chapters)('observing chapter %i preserves simulation, input and replay',chapter=>{
  for(let n=(chapter-1)*chapterSize+1;n<=chapter*chapterSize;n++){
    const input=challenge(n,example([3,1,0,7,9],3),false,[],{destination:'mountains',assault:'bridge'})
    const before=structuredClone(input)
    const expected=simulate(before)
    const f=finish(input)
    expect([f.t,f.outcome]).toEqual([expected.ticks,expected.winner])
    expect(f.units.map(u=>({...u.stats,side:u.side,slot:u.slot,id:u.id,hp:u.hp}))).toEqual(expected.stats)
    expect(review(f,5)).toEqual(review(finish(before),5))
    expect(input).toEqual(before)
  }
})
test('first dash and forced movement survive expiry, roots and rear starts do not count',()=>{
  const fight=finish(setup())
  expect(fight.forced).toMatchObject({tick:60,text:'Отброс · Рута → Панцирник'})
  expect(fight.dash).toMatchObject({tick:60,text:expect.stringContaining('Скакун')})
  const blocked=new ExpeditionFight({...setup(),teams:[example([1]),example([71])]})
  blocked.put(blocked.units[0],blocked.units[1],'root',100)
  for(let i=0;i<60;i++)blocked.step()
  expect(blocked.dash).toBeUndefined()
  const rear=finish({...setup(),teams:[example([1]),[null,null,...example([71])]]})
  expect(rear.dash).toBeUndefined()
})
test('a loss retains the exact slot, first loss time and remaining health across replay',()=>{
  const f=finish({...setup(),teams:[[null,null,null,null,...example([69],1)],example([74],35)]})
  const r=review(f,1)
  expect(r).toMatchObject({heading:'Поражение',focus:4,survivors:1,count:1})
  expect(r.moments[0].tick).toBe(f.t)
  expect(r.percent).toBe(100*f.units[1].hp/f.units[1].max)
  expect(r.advice).toContain('одна героиня')
  expect(review(f,2).advice).toContain('свободные места')
})
test('timeout, simultaneous knockout, tied losses and return to battle are distinct',()=>{
  const f=new ExpeditionFight({...setup(),teams:[example([1,2]),example([71,73])]})
  f.t=900
  f.units[2].hp-=1
  expect(review(f,2).health).not.toBe('100%')
  f.units[2].dead=true
  f.units[3].hp=f.units[3].max/2
  expect(review(f,2)).toMatchObject({heading:'Время вышло',survivors:1,count:2,
    percent:100*f.units[3].hp/(f.units[2].max+f.units[3].max)})
  f.t=30
  f.units.forEach(u=>u.hp=0)
  f.step()
  expect(review(f,2)).toMatchObject({heading:'Оба отряда выбыли',focus:-1,percent:0})
  expect(f.firstLoss?.slots).toEqual([0,1])
  f.units[0].dead=false
  f.units[0].hp=1
  const victory=review(f,2)
  expect(victory.moments[0].text).toContain('вернулась')
  expect(victory.advice).toBe('')
})
