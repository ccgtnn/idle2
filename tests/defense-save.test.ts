import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {progress} from '../src/apps/progress/session'
it('stores clearance once and keeps the wallet intact across reloads',async()=>{
 const options={name:'forest-test',read:()=>null,seed:()=>43,now:()=>1800000000000}
 const p=progress(options)
 await p.load()
 const before=p.current.value!
 expect(before).toBeDefined()
 expect(await p.defenseCopies()).toEqual({})
 await Promise.all([p.clearForest(),p.clearForest()])
 expect(p.current.value!.revision).toBe(before.revision+1)
 expect(p.current.value!.wallet).toEqual(before.wallet)
 expect(await p.history()).toEqual([])
 await p.archive()
 p.close()
 const q=progress(options)
 await q.load()
 expect(q.current.value!.forestCleared).toBe(true)
 q.close()
})
it('unlocks 96 stages in order and keeps repeat victories idempotent',async()=>{
 const options={name:'campaign-test',read:()=>null,seed:()=>43,now:()=>1800000000000}
 const p=progress(options)
 await p.load()
 const before=p.current.value!
 for(const n of [0,2,1.5,NaN,97])await expect(p.clearForest(n)).rejects.toThrow()
 for(let n=1;n<=96;n++)await Promise.all([p.clearForest(n),p.clearForest(n)])
 await p.clearForest(3)
 expect(p.current.value!.revision).toBe(before.revision+96)
 expect(p.current.value!.wallet).toEqual(before.wallet)
 await p.archive()
 p.close()
 const q=progress(options)
 await q.load()
 expect(q.current.value!.forestStage).toBe(96)
 await expect(q.clearForest(97)).rejects.toThrow()
 q.close()
})
import {completed} from '../src/core/territories'
it('retains a legacy forest victory',()=>{
 expect(completed({forestCleared:true})).toBe(1)
 expect(completed({})).toBe(0)
})
