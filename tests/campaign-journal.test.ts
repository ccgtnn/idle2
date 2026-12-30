import 'fake-indexeddb/auto'
import {expect,it,vi} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {openProgress} from '../src/apps/progress/storage'

it('only loads milestone fights of the selected chapter and rejects stale journal reads',async()=>{
 const name='journal-chapter',opts={name,read:()=>null,now:()=>1797997320000,seed:()=>1}
 const p=progress(opts)
 await p.load()
 const db=await openProgress(name)
 try{
  const tx=db.transaction('records','readwrite'),store=tx.objectStore('records')
  // Reverse primary key order and interleave unrelated receipts.
  for(let stage=1;stage<=397;stage++){
   const team=[null,{id:stage%70},null,{id:(stage+1)%70},null]
   const result={type:'campaign',stage,input:{teams:[team,[]]}}
   store.add({revision:2*stage-2,result},'op/'+(1000-stage))
   store.add({revision:2*stage-1,result:{type:'house'}},'op/house-'+stage)
  }
  await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)})
  const all=vi.spyOn(IDBIndex.prototype,'getAll')
  const get=vi.spyOn(IDBObjectStore.prototype,'get')
  try{
   expect(await p.campaignTeams(20)).toEqual({385:[35,36],390:[40,41],395:[45,46]})
   expect(all).not.toHaveBeenCalled()
   expect(get.mock.calls.map(([key])=>key).filter(key=>key!=='current')).toEqual(['op/615','op/610','op/605'])
  }finally{get.mockRestore();all.mockRestore()}
  await expect(p.campaignTeams(0)).rejects.toThrow()
  await expect(p.campaignTeams(21)).rejects.toThrow()
  const other=progress(opts)
  try{
   await other.load()
   await other.reset()
   await expect(p.campaignTeams(1)).rejects.toThrow(/вкладки/)
  }finally{other.close()}
 }finally{p.close();db.close()}
})
