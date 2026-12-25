import {expect,it} from 'vitest'
import {equip,begin,cast,enemyMax,foes,tick} from '../src/modules/dungeon/battle'
import {atPeak,multiplier,startMove} from '../src/modules/dungeon/series'
import {battleClock} from '../src/modules/dungeon/battleClock'
import {layout} from '../src/modules/dungeon/floors'
import {initial,enter,checkpoint,decode,encode} from '../src/modules/dungeon/progress'
import {skills,spent} from '../src/modules/dungeon/tree'
import {turn} from '../src/modules/dungeon/turn'
import {hint} from '../src/modules/dungeon'

const now=1700000000000
const build=Object.fromEntries(skills.map(([key])=>[key,10]))
it('round trips floor snapshots with all talents and preserves the entry',()=>{
 const p=enter({...initial(now),build,xp:spent(build),hp:160},now,'tiger',1,0,true,true,true)
 expect(foes).toHaveLength(100)
 for(let round=0;round<foes.length;round++){
  const fight=equip(begin(round,'tiger',43),build)
  const board=layout(round,43+round,43)
  const next=checkpoint(p,{fight,board},now)
  expect(decode(encode(next))).toEqual(next)
  expect(next.run!.fight.enemy).toBe(enemyMax(fight))
 }
 expect(p.run!.fight.round).toBe(0)
})
it('preserves old secured bags, rejects inconsistent builds and round trips a settled move',()=>{
 const p=enter(initial(now),now,'solo',1,0,true,true,true)
 const {fight,board}=p.run!
 const [a,b]=hint(board)!
 const {result,outcomes}=turn(board,a,b,fight)
 const after=checkpoint(p,{fight:outcomes.at(-1)!,board:result!.state},now+1)
 expect(decode(encode(after))).toEqual(after)
 const old=JSON.parse(encode(p))
 delete old.run.fight.bankedOre
 old.run.fight.ore=17
 expect(decode(JSON.stringify(old)).run!.fight.bankedOre).toBe(17)
 old.run.fight.build={life:1}
 expect(()=>decode(JSON.stringify(old))).toThrow('build')
})
it('marks a capped series regardless of the upgraded multiplier',()=>{
 let f=equip(begin(),{cap:10})
 for(let i=0;i<9;i++)f=startMove(f)
 expect(atPeak(f)).toBe(false)
 f=startMove(f)
 expect(atPeak(f)).toBe(true)
 expect(multiplier(f)).toBe(4.5)
 expect(atPeak(tick(f,3000))).toBe(false)
})
it('charges a rejected swap for both clocks and freezes committed playback',()=>{
 const f=startMove(equip(begin(),{}))
 const clock=battleClock()
 clock.advance(1,f,true,false)
 const a=clock.advance(226,f,true,false)
 if(!a||a==='pause')throw Error('expected running clock')
 expect(a.next.elapsed).toBe(225)
 expect(a.next.streakMs).toBe(2775)
 expect(clock.advance(451,a.next,false,true)).toBeUndefined()
 expect(clock.advance(2000,a.next,true,false)).toBe('pause')
})
it('keeps the public ultimate API and charge cost',()=>{
 const f={...equip(begin(6,'tiger',43),{}),charge:9}
 const g=cast(f)
 expect(g.enemy).toBe(f.enemy-48)
 expect(g.charge).toBe(0)
 expect(f.charge).toBe(9)
})
