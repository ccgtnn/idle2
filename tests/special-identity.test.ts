import 'fake-indexeddb/auto'
import {progress} from '../src/apps/progress/session'
import {expect,it} from 'vitest'
import {initialGame,settle,validateGame,type Game} from '../src/apps/progress/settle'
import {save,type Diary,type Importance} from '../src/modules/special'
import {encode,importDiary} from '../src/modules/special/ui'

const at=Date.parse('2026-12-23T12:00:00+05:00')
const walk={kind:'task',title:'Прогулка',importance:1,done:true} as const
function write(s:Game,rows:Diary,restore=false){
 const result=settle(s,{at,rows:restore?importDiary(encode(rows),at):rows,restore,chapter:1,id:String(s.revision+1)})
 s.revision++
 return result
}
function add(s:Game,importance:Importance){
 return write(s,save(s.rows,at,{...walk,importance},undefined,s.limits.lastId))
}
function restart(s:Game):Game{
 const copy=structuredClone(s)
 validateGame(copy,'2026-12-23')
 return copy
}
for(const order of [[3,1],[1,3]] as const){
 it('preserves paid walks across empty v1 and manual recreation '+order.join(' → '),()=>{
  let s=initialGame([],41)
  add(s,1)
  add(s,3)
  expect(s.wallet).toMatchObject({crystals:200,gold:480,xp:320,essence:48,wood:40})
  expect(s.recent.flatMap(r=>r.rolls)).toHaveLength(2)
  const before=restart(s)
  write(s,[],true)
  for(const importance of order){
   s=restart(s)
   add(s,importance)
  }
  expect(s.wallet).toEqual(before.wallet)
  expect(s.rates).toEqual(before.rates)
  expect(s.recent).toEqual(before.recent)
  expect(s.limits.paid).toEqual(before.limits.paid)
  expect(s.rows.map(r=>s.limits.ids!.aliases[r.id])).toEqual(order.map(n=>n===1?1:2))
 })
}
it('rejects a different unfinished task under a removed v1 number',()=>{
 const s=initialGame([],41)
 add(s,1)
 write(s,[],true)
 const before=restart(s)
 const other=save([],at,{...walk,title:'Уборка',done:false})
 expect(()=>write(s,other,true)).toThrow(/Сверьте/)
 expect(s.limits).toEqual(before.limits)
 expect(s.rows).toEqual([])
 expect(s.wallet).toEqual(before.wallet)
})
it('stops an ambiguous correction and accepts the original numbers',()=>{
 const s=initialGame([],41)
 add(s,1)
 add(s,3)
 const original=s.rows
 write(s,[],true)
 const before=restart(s)
 expect(()=>add(s,2)).toThrow(/Сверьте важность/)
 expect(s).toEqual(before)
 expect(write(s,original,true)).toEqual([])
})
it('edits one of two identical live tasks without moving the other reward',()=>{
 const s=initialGame([],41)
 add(s,1)
 add(s,1)
 const renamed={...walk,title:'Уборка',importance:3} as const
 const [extra]=write(s,save(s.rows,at,renamed,2))
 expect(extra).toMatchObject({key:'task/2',from:1,units:3,rolls:[]})
 expect(s.limits.paid).toEqual({'task/1':1,'task/2':3})
 expect(s.wallet.crystals).toBe(200)
 expect(s.recent.flatMap(r=>r.rolls)).toHaveLength(2)
})
it('keeps the committed profile on ambiguous partial restore after reopening IndexedDB',async()=>{
 const open=()=>progress({name:'walks',read:()=>null,now:()=>at,seed:()=>41})
 const first=open()
 const rows=save(save([],at,walk),at,walk)
 const session=await first.load()
 expect(await session.persist(rows)).toBe('')
 expect(await session.persist([],true)).toBe('')
 const before=await first.archive()
 first.close()
 const second=open()
 const reopened=await second.load()
 expect(await reopened.persist(save([],at,walk,undefined,2))).toMatch(/Сверьте/)
 expect(await second.archive()).toBe(before)
 expect(await reopened.persist(rows,true)).toBe('')
 expect(second.current.value?.wallet.crystals).toBe(100)
 second.close()
})
