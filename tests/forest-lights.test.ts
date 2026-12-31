import {expect,it} from 'vitest'
import {advanceLight,simulate,type Fighter} from '../src/modules/forest-lights'

it('keeps extra movement from rewinding the light and resets at dawn',()=>{
 const s={day:1,pos:1,mapNumber:1}
 expect(advanceLight(11,s,s)).toBe(11)
 expect(advanceLight(11,s,{...s,pos:2})).toBe(12)
 expect(advanceLight(12,s,{...s,day:2})).toBe(0)
 expect(advanceLight(12,s,s,true)).toBe(0)
})

it('replays Phoenix, Mirror and Raven without spending the input army',()=>{
 const unit=(id:number,kind:number,hp:number,atk:number,side=0):Fighter=>({
  id,kind,hp,max:hp,atk,side,slot:id,front:true,col:0,ranged:true
 })
 const army=[unit(0,11,1,1),unit(1,19,5,1),unit(2,15,5,1),unit(3,7,9,2,1)]
 const original=structuredClone(army)
 const replay=simulate(army)
 expect(replay.events.flatMap(e=>'trigger' in e?[e.trigger]:[])).toEqual(['Пепел Феникса','Эхо · Пепел Феникса','Крик ворона'])
 expect(replay.won).toBe(true)
 expect(simulate(army)).toEqual(replay)
 expect(army).toEqual(original)
})
