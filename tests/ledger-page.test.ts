import 'fake-indexeddb/auto'
import {it,expect,vi} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {save} from '../src/modules/special'
import {openProgress,readOperations} from '../src/apps/progress/storage'
import {readHistoryPage,type PageQuery} from '../src/apps/progress/ledger-page'
import {entries,type RecordOp} from '../src/apps/progress/history'

const at=1797997320000
const open=(name:string)=>progress({name,now:()=>at,read:()=>null,seed:()=>1})

// Build an actual schema-1 database, with IDs deliberately out of revision order.
async function legacy(name:string,count:number){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open(name,1)
  req.onupgradeneeded=()=>req.result.createObjectStore('records')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 const tx=db.transaction('records','readwrite'),store=tx.objectStore('records')
 store.add({revision:count},'current')
 store.add({completed:true,source:null},'backup')
 for(let revision=0;revision<count;revision++){
  const id=String(count-revision)
  const result=revision===0?{type:'starter',amounts:{ticket_normal:20},at}
   :revision===1?{type:'campaign',stage:5,amounts:{xp:30},at}
   :revision===2?{type:'meeting'}
   :{type:'house',kind:'collect',earned:{gold:revision},cost:{},at}
  store.add({id,revision,result},'op/'+id)
 }
 await new Promise<void>((ok,fail)=>{tx.oncomplete=()=>ok();tx.onabort=fail})
 db.close()
}

it('upgrades v1, reads a bounded first page and traverses the same ordered receipts',async()=>{
 const name='ledger-schema1',revision=313
 await legacy(name,revision)
 const db=await openProgress(name)
 const all=await readOperations<RecordOp>(db,revision)
 const page=(query:PageQuery)=>readHistoryPage(db,{revision},query)
 const full=vi.spyOn(IDBObjectStore.prototype,'getAll')
 const ranged=vi.spyOn(IDBIndex.prototype,'getAll')
 try{
  const first=await page({})
  expect(first.rows).toHaveLength(15)
  expect(full).not.toHaveBeenCalled()
  expect(ranged).toHaveBeenCalledTimes(1)
  const range=ranged.mock.calls[0][0] as IDBKeyRange
  expect(range.includes([0,'old'])).toBe(false)
  expect(range.includes([312,'new'])).toBe(true)
  const rows=[...first.rows]
  let next=first.next
  while(next){
   const result=await page({from:next})
   rows.push(...result.rows)
   next=result.next
  }
  expect(rows).toEqual(entries(all))
  expect((await page({altar:true})).rows.map(r=>r.source)).toEqual(['Алтарь'])
  expect((await page({source:'Дом'})).rows).toEqual(rows.slice(0,15))
  expect((await page({source:'Поход'})).rows.map(r=>r.amounts)).toEqual([{xp:30}])
  expect((await page({item:'ticket_normal'})).rows.map(r=>r.source)).toEqual(['Алтарь'])
  expect(await page({item:'wood'})).toEqual({rows:[]})
  expect(await readOperations(db,revision,undefined,'campaign')).toHaveLength(1)
  expect(await readOperations(db,revision,undefined,'recruit')).toHaveLength(0)
 }finally{full.mockRestore();ranged.mockRestore();db.close()}
})

it('continues inside a multi-reward receipt, honours cost filters and rejects a stale cursor',async()=>{
 let time=at
 const p=progress({name:'multi-page',now:()=>time,read:()=>null,seed:()=>1})
 const session=await p.load()
 try{
  await session.persist(save([],at,{kind:'training',strength:true,pushups:25,squats:25,abs:25}))
  await p.building('build')
  for(let i=0;i<14;i++){
   time+=3600000
   await p.building(i===0?'upgrade':'collect')
  }
  const original=await p.archive()
  const first=await p.historyPage({})
  expect(first.next?.offset).toBe(1)
  const second=await p.historyPage({from:first.next})
  expect(second.next).toBeUndefined()
  expect([...first.rows,...second.rows]).toEqual(await p.history())
  const wood=await p.historyPage({source:'Дом',item:'wood'})
  expect(wood.rows.at(-1)?.cost?.wood).toBe(40)
  expect(await p.archive()).toBe(original)
  time+=3600000
  await p.building('collect')
  expect((await p.historyPage({source:'Дом'})).next).toBeUndefined()
  await expect(p.historyPage({from:first.next})).rejects.toThrow(/Обновите/)
 }finally{p.close()}
})

it('cancels abandoned filters and catches changes in another tab, including reset',async()=>{
 const a=open('ledger-tabs'),b=open('ledger-tabs')
 await a.load();await b.load()
 try{
  const abort=new AbortController()
  const pending=a.historyPage({signal:abort.signal})
  abort.abort()
  await expect(pending).rejects.toMatchObject({name:'AbortError'})
  await b.starter()
  await expect(a.historyPage({})).rejects.toThrow(/Обновите/)
  await b.reset()
  await expect(a.historyPage({})).rejects.toThrow(/Обновите/)
  expect(await b.historyPage({})).toEqual({rows:[]})
 }finally{a.close();b.close()}
})
