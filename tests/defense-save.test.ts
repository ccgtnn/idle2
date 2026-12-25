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
