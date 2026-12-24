import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {catalog,details,owned,type Item} from '../src/modules/inventory/wallet'
import {progress} from '../src/apps/progress/session'
import {save} from '../src/modules/special'
import {openProgress,install,commit,readOperations} from '../src/apps/progress/storage'
import {manage} from '../src/apps/progress/house'
import {pack,unpack} from '../src/apps/game/archive'
import type {Game} from '../src/apps/progress/settle'
const t=1797997320000
let now=t
const open=(name:string)=>progress({name,now:()=>now,read:()=>null,seed:()=>1})
it('includes all live items once, ignores empty stacks and sandbox balances',()=>{
 const ids=Object.keys(catalog) as Item[]
 const wallet=Object.fromEntries(ids.map(id=>[id,1]))
 expect(Object.keys(details).sort()).toEqual(ids.sort())
 expect([1,2,3,4].flatMap(i=>owned(wallet,i)).sort()).toEqual(ids)
 expect(owned({wood:0,crystals:20})).toEqual(['crystals'])
 expect(owned({})).toEqual([])
})
it('preserves mixed receipts with gross and cost separated through archive restore',async()=>{
 const p=open('mixed'),s=await p.load()
 await p.building('build')
 await s.persist(save([],now,{kind:'training',strength:true,pushups:0,abs:0,squats:0}))
 now+=3600000
 await p.building('upgrade')
 now+=3600000
 await p.building('collect')
 const text=await p.archive(),rows=await p.history()
 expect(rows.map(r=>r.source)).toEqual(['Дом','Дом','Pip-Boy'])
 expect(rows[1].amounts).toEqual({gold:120,wood:10})
 expect(rows[1].cost).toEqual({gold:480,wood:40})
 expect(await p.archive()).toBe(text)
 const target=open('target-ledger')
 await target.load()
 target.close()
 const db=await openProgress('target-ledger')
 await install<Game>(db,()=>null,x=>!x.revision,(await unpack(await pack(text),now)).copy)
 db.close()
 const restored=open('target-ledger');await restored.load()
 expect(await restored.history()).toEqual(rows)
 expect(restored.current.value?.wallet).toEqual(p.current.value?.wallet)
 restored.close();p.close()
})
it('does not include an aborted or replayed operation twice and rejects stale views',async()=>{
 const p=open('ledger-replay')
 await p.load();await p.building('build')
 const db=await openProgress('ledger-replay')
 const run=(id:string,fail=false)=>commit(db,()=>null,{id,signature:id,revision:1},(s:Game)=>{
  const r=manage(s,'collect',now+3600000)
  if(fail)throw Error('abort')
  return r
 })
 await expect(run('failed',true)).rejects.toThrow()
 expect(await p.history()).toEqual([])
 await run('ok');expect((await run('ok')).replay).toBe(true)
 await expect(p.history()).rejects.toThrow(/Обновите/)
 expect(await readOperations(db,2)).toHaveLength(2)
 db.close();p.close()
})
