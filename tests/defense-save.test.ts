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

import {pack,unpack} from '../src/apps/game/archive'
import {readMastery,learn} from '../src/modules/defense'
it('archives and restores mastery and forest receipts without economy changes',async()=>{
 const now=1800000000000,options={name:'forest-mastery-test',read:()=>null,seed:()=>43,now:()=>now}
 const p=progress(options);await p.load()
 const before=p.current.value!
 const m=readMastery({best:[10,0],ranks:Array(9).fill(0)})
 expect(learn(m,0)).toBe(true)
 await p.saveForestMastery(m);await p.saveForestMastery(m)
 await p.clearForest(1);await p.clearForest(2)
 expect(p.current.value!.revision).toBe(before.revision+3)
 expect(await p.history()).toEqual([])
 const file=await pack(await p.archive()),{copy}=await unpack(file,now)
 expect(copy.current.forestMastery).toEqual(m)
 expect(copy.current.forestStage).toBe(2)
 expect(copy.current.wallet).toEqual(before.wallet)
 await expect(p.saveForestMastery(readMastery())).rejects.toThrow()
 p.close();const q=progress(options);await q.load()
 expect(q.current.value!.forestMastery).toEqual(m);q.close()
})
