import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {openProgress,migrate,commit,snapshot} from '../src/apps/progress/storage'
import {initialGame,validateGame,settle,type Game} from '../src/apps/progress/settle'
import {encode,decode} from '../src/modules/special/ui'
import {save} from '../src/modules/special'
const today='2026-12-23',at=1797997320000
it('persists the exact original drop and maxima across abort, retry, restart and rollback',async()=>{
 const source=encode([])
 const read=()=>source
 const load=async()=>{
  const db=await openProgress('receipt')
  await migrate(db,read,raw=>initialGame(decode(raw!,today),2000),s=>validateGame(s,today))
  return db
 }
 let db=await load()
 const task={kind:'task',done:true,title:'Личное дело',importance:2} as const
 const add=(id:string,revision:number,fail=false)=>commit(db,read,{id,revision,signature:id},(s:Game)=>{
  const receipts=settle(s,{id,at,rows:save(s.rows,at,task),chapter:1,restore:false})
  if(fail)throw Error('interrupted')
  return receipts
 })
 await expect(add('A',0,true)).rejects.toThrow()
 expect((await snapshot<Game>(db)).current.wallet).toEqual({})
 const a=await add('A',0)
 await add('B',1)
 db.close()
 db=await load()
 const retry=await add('A',0)
 expect(retry.result).toEqual(a.result)
 expect(retry.result[0].rolls).toHaveLength(1)
 expect(retry.state.wallet.crystals).toBe(200)
 const frozen=await snapshot<Game>(db,true)
 const copy=JSON.parse(JSON.stringify(frozen))
 expect(copy.current.limits.paid).toEqual({'task/1':2,'task/2':2})
 expect(copy.operations).toHaveLength(2)
 expect(JSON.stringify(copy.operations)).not.toContain(task.title)
 expect(decode(encode(copy.current.rows),today)).toEqual(retry.state.rows)
 expect(copy.backup.source).toBe(source)
 await expect(add('C',2)).rejects.toThrow(/остановлена/)
 db.close()
})
