import 'fake-indexeddb/auto'
import {expect,it,vi} from 'vitest'
import {install,migrate,openProgress,snapshot,type Snapshot} from '../src/apps/progress/storage'
import {exportSnapshot} from '../src/apps/progress/export'

const initial=():Snapshot=>({version:2,migrated:true,revision:0,frozen:false})
const ignore=()=>{}
async function seed(db:IDBDatabase,n:number){
 await migrate(db,()=>null,initial,ignore)
 const tx=db.transaction('records','readwrite')
 const store=tx.objectStore('records')
 for(let i=n;i>0;i--)store.put({id:String(i),revision:i-1,signature:'["тест",\\]',result:[]},'op/'+i)
 store.put({...initial(),revision:n},'current')
 await new Promise<void>((resolve,reject)=>{
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(tx.error)
 })
}

it.each([0,256,513])('exports %i operations in bounded reads, byte-identical to a single snapshot',async n=>{
 const db=await openProgress('export-'+n)
 await seed(db,n)
 const expected=JSON.stringify(await snapshot(db))
 const read=vi.spyOn(IDBObjectStore.prototype,'getAll')
 try{
  expect(await exportSnapshot(db,ignore,ignore)).toBe(expected)
  expect(read.mock.calls.map(call=>call[1])).toEqual(Array(Math.floor(n/256)+1).fill(256))
 }finally{read.mockRestore();db.close()}
})

it('keeps the old revision and every receipt together while another tab clears the journal',async()=>{
 const db=await openProgress('concurrent-export'),tab=await openProgress('concurrent-export')
 await seed(db,300)
 const expected=await snapshot(db)
 const text=await exportSnapshot(db,()=>{
  const store=tab.transaction('records','readwrite').objectStore('records')
  store.delete(IDBKeyRange.bound('op/','op/\uffff'))
  store.put(initial(),'current')
 },ignore)
 expect(JSON.parse(text)).toEqual(expected)
 expect((await snapshot(db)).operations).toHaveLength(0)
 db.close();tab.close()
})

it('fails closed on invalid snapshots and on errors while attaching the descent',async()=>{
 const db=await openProgress('export-failure')
 await expect(exportSnapshot(db,ignore,ignore)).rejects.toThrow('формат')
 await seed(db,1)
 await expect(exportSnapshot(db,()=>{throw Error('спуск')},ignore)).rejects.toThrow('спуск')
 expect((await snapshot(db)).operations).toHaveLength(1)
 db.close()
})

it('refuses restore when only journal entries remain without fetching their bodies',async()=>{
 const db=await openProgress('restore-nonempty')
 await seed(db,1)
 const read=vi.spyOn(IDBObjectStore.prototype,'getAll')
 try{
  await expect(install(db,()=>null,()=>true,{current:initial(),backup:{source:null},operations:[]})).rejects.toThrow('пустой')
  expect(read).not.toHaveBeenCalled()
 }finally{read.mockRestore();db.close()}
})
