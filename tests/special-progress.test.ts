import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {migrate,commit,openProgress,snapshot} from '../src/apps/progress/storage'
import {emptyLimits,advance} from '../src/apps/progress/limits'
import {encode,decode} from '../src/modules/special/ui'
import {save,type Diary} from '../src/modules/special'
const now=1797997320000,today='2026-12-23'
const workout=(rows:Diary,pushups:number)=>save(rows,now,{kind:'training',strength:false,pushups,squats:0,abs:0})
const task={kind:'task',title:'Тест',done:true,importance:2} as const
const init=(raw:string|null)=>({version:2 as const,migrated:true as const,revision:0,frozen:false,rows:decode(raw!,today),limits:emptyLimits()})
type State=ReturnType<typeof init>
it('verifies original, aborts initialization and writes, serializes tabs, freezes latest snapshot',async()=>{
 const db=await openProgress('test'),tab=await openProgress('test')
 let original=encode(workout([],10))
 const read=()=>original
 const load=()=>migrate(db,read,init,s=>{decode(encode(s.rows),today)})
 await expect(migrate(db,read,init,()=>{throw Error('stop')})).rejects.toThrow('stop')
 const first=await load()
 const a={id:'A',revision:0,signature:'task'}
 const apply=(s:State)=>{s.rows=save(s.rows,now,task);advance(s.limits,s.rows,9,false);return s.rows.length}
 await expect(commit(db,read,a,(s:State)=>{apply(s);throw Error('abort')})).rejects.toThrow('abort')
 expect(await load()).toEqual(first)
 const writes=await Promise.allSettled([commit(db,read,a,apply),commit(tab,read,{...a,id:'other'},apply)])
 expect(writes.map(w=>w.status)).toEqual(['fulfilled','rejected'])
 await commit(db,read,{...a,id:'B',revision:1},apply)
 const repeated=await commit(tab,read,a,apply)
 expect([repeated.result,repeated.state.rows.length]).toEqual([2,3])
 await expect(commit(db,read,{...a,signature:'other'},apply)).rejects.toThrow(/Другие/)
 const old=original
 original='late'
 await expect(commit(db,read,a,apply)).rejects.toThrow(/Старая/)
 original=old
 const copy=await snapshot<State>(db,true)
 expect(copy.backup.source).toBe(old)
 expect(copy.operations).toHaveLength(2)
 expect(decode(encode(copy.current.rows),today)).toEqual((await load()).rows)
 expect((await load()).limits.paid['task/3']).toBe(2)
 await expect(commit(tab,read,a,apply)).rejects.toThrow(/остановлена/)
 db.close();tab.close()
})
it('retains maxima through deletion, other tasks, import and correction',()=>{
 for(const other of [true,false]){
  const limits=emptyLimits()
  let rows=workout([],10)
  const credit=(importing=false)=>advance(limits,rows,9,importing).filter(f=>f.kind==='pushups').map(f=>f.units-f.from)
  expect(credit()).toEqual([10])
  if(other)rows=save(rows,now,task)
  for(const n of [0,10,12]){rows=workout(rows,n);expect(credit()).toEqual(n===12?[2]:[])}
  for(const n of [30,9]){rows=workout(rows,n);expect(credit(true)).toEqual([])}
  rows=workout(rows,31);expect(credit()).toEqual([1])
 }
})

it('does not silently reinitialize after a committed snapshot disappears',async()=>{
 const db=await openProgress('missing')
 const read=()=>encode([])
 const load=()=>migrate(db,read,init,()=>{})
 await load()
 db.transaction('records','readwrite').objectStore('records').delete('current')
 await expect(load()).rejects.toThrow(/Неполный/)
 db.close()
})
it('keeps a high-water ID through deletion and older v1 imports',()=>{
 const rows=workout([],10)
 const empty=workout(rows,0)
 const newer=save(empty,now,task,undefined,rows[0].id)
 expect(newer[0].id).toBe(2)
 expect(save([],now,task,undefined,2)[0].id).toBe(3)
})
