import {it,expect} from 'vitest'
import {battleClock} from '../src/modules/dungeon/battleClock'
import {begin} from '../src/modules/dungeon/battle'
import {journeyStore} from '../src/modules/dungeon/journey'
import {initial} from '../src/modules/dungeon/progress'

it('discards paused and offline time and pauses after a long frame',()=>{
 const clock=battleClock(),f=begin()
 clock.advance(100,f,true,false)
 clock.advance(10000,f,false,false)
 expect(clock.advance(10100,f,true,false)).toMatchObject({next:{elapsed:100}})
 expect(clock.advance(15000,f,true,false)).toBe('pause')
 clock.reset()
 expect(clock.advance(50000,f,true,false)).toMatchObject({next:{elapsed:0}})
})
it('keeps a damaged original and allows only temporary play',()=>{
 let writes=0
 const file={read:()=>'{',write:()=>{writes++;return true}}
 const profile={value:initial(100)},warning={value:''},conflict={value:false}
 const store=journeyStore(file,()=>200,profile,warning,conflict)
 store.supply()
 expect(profile.value.crystals).toBe(2000)
 expect(warning.value).toContain('повреждено')
 expect(writes).toBe(0)
})
it('does not apply or retry a transaction after a stale-tab conflict',()=>{
 let writes=0
 const file={read:()=>null,write:()=>{writes++;return false}}
 const profile={value:initial(100)},conflict={value:false}
 const store=journeyStore(file,()=>200,profile,{value:''},conflict)
 store.supply();store.supply()
 expect(conflict.value).toBe(true)
 expect(profile.value.crystals).toBe(1000)
 expect(writes).toBe(1)
})
