import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {openProgress,restart} from '../src/apps/progress/storage'
import {newRun} from '../src/apps/progress/settle'
import {pack,unpack} from '../src/apps/game/archive'
import {save} from '../src/modules/special'
import {win,challenge} from '../src/apps/game/expedition/river'
import {teamOf,arrange} from '../src/apps/game/expedition/formation'

const at=1797997320000
const options=(name:string)=>({name,now:()=>at,read:()=>null,seed:()=>48998,win})

it('starts over without deleting the diary or paying twice for prior activity',async()=>{
 const opts=options('restart-game')
 const p=progress(opts),session=await p.load()
 const training={kind:'training',strength:true,pushups:25,squats:0,abs:0} as const
 const rows=save([],at,training)
 await session.persist(rows)
 await p.starter()
 await p.summon('normal',10)
 await p.clearForest()
 await p.answer('lost')
 const book=p.current.value!.party!.book
 await p.victory(1,challenge(1,teamOf(book,arrange(book)),false))
 const paid=structuredClone(p.current.value!.limits.paid)
 await p.reset()
 expect(await p.history()).toEqual([])
 expect(await p.defenseCopies()).toEqual({})
 expect(p.reward.value).toEqual([])
 const {copy}=await unpack(await pack(await p.archive()),at)
 expect(copy.operations).toEqual([])
 expect(copy.current).toMatchObject({revision:0,wallet:{},maxReachedChapter:1,rows,limits:{baseline:paid}})
 for(const k of ['starterClaimed','party','meeting','house','forestStage','forestCleared','campaignStage'])
  expect(copy.current).not.toHaveProperty(k)
 p.close()
 const fresh=progress(opts),journal=await fresh.load()
 expect(journal.rows).toEqual(rows)
 expect(await journal.persist(rows)).toBe('')
 expect(fresh.current.value!.wallet).toEqual({})
 expect(await journal.persist(save(rows,at,{...training,pushups:26}))).toBe('')
 expect(fresh.current.value!.wallet.crystals).toBe(1)
 await fresh.starter()
 expect(fresh.current.value!.wallet.ticket_normal).toBe(20)
 await unpack(await pack(await fresh.archive()),at)
 fresh.close()
})
it('rejects stale resets and writes even when the new game reaches the same revision',async()=>{
 const opts=options('restart-stale')
 const a=progress(opts),b=progress(opts)
 await a.load()
 await b.load()
 await a.starter()
 await expect(b.reset()).rejects.toThrow()
 await a.reset()
 await expect(b.starter()).rejects.toThrow()
 await expect(b.history()).rejects.toThrow()
 await expect(b.reset()).rejects.toThrow()
 await a.starter()
 expect(a.current.value!.wallet.ticket_normal).toBe(20)
 a.close()
 b.close()
})
it('rolls back journal deletion and snapshot together if the original changes',async()=>{
 const opts=options('restart-abort')
 const p=progress(opts)
 await p.load()
 await p.starter()
 const before=await p.archive()
 const db=await openProgress(opts.name)
 let reads=0
 await expect(restart(db,()=>++reads===1?null:'changed',p.current.value!,s=>newRun(s,1))).rejects.toThrow()
 expect(await p.archive()).toEqual(before)
 db.close()
 p.close()
})

it('does not move queued construction, gifts or diary earnings into a reset game',async()=>{
 const opts=options('restart-queue')
 const p=progress(opts)
 try{
  const diary=await p.load()
  const rows=save([],at,{kind:'training',strength:false,pushups:25,squats:0,abs:0})
  for(let i=0;i<2;i++){
   const [reset,house,gift,training]=await Promise.allSettled([
    p.reset(),p.building('build'),p.starter(),diary.persist(rows)
   ])
   expect(reset.status).toBe('fulfilled')
   expect(house.status).toBe('rejected')
   expect(gift.status).toBe('rejected')
   expect(training).toMatchObject({status:'fulfilled',value:expect.stringMatching(/заново/)})
   const state=JSON.parse(await p.archive())
   expect(state.operations).toEqual([])
   expect(state.current).toMatchObject({revision:0,wallet:{},rows:[]})
   expect(state.current.house).toBeUndefined()
  }
  await Promise.all([p.building('build'),p.starter()])
  expect(p.current.value?.house?.level).toBe(1)
  expect(p.current.value?.wallet.ticket_normal).toBe(20)
 }finally{p.close()}
})

it('keeps pre-refresh actions out of a new game started in another tab',async()=>{
 const opts=options('restart-refresh')
 const a=progress(opts),b=progress(opts)
 try{
  await a.load()
  const diary=await b.load()
  await a.reset()
  const [refresh,build]=await Promise.allSettled([diary.reload!(),b.building('build')])
  expect(refresh.status).toBe('fulfilled')
  expect(build.status).toBe('rejected')
  expect(await a.history()).toEqual([])
  await b.building('build')
  expect(b.current.value?.house?.level).toBe(1)
 }finally{a.close();b.close()}
})
