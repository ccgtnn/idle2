import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {recruit,signature} from '../src/apps/progress/recruit'
import {initialGame,type Game} from '../src/apps/progress/settle'
import {progress} from '../src/apps/progress/session'
import {commit,openProgress,install} from '../src/apps/progress/storage'
import {save} from '../src/modules/special'
import {pack,unpack} from '../src/apps/game/archive'
import {initial,pool} from '../src/modules/summon'
import {ids,roster,maxStars} from '../src/modules/heroes'
const at=1797997320000
function ready(){
 const s=initialGame([],7)
 s.wallet={ticket_normal:100,ticket_gold:100,chest_sr:100,chest_ssr:100}
 return s
}
it('routes every possible drop to a valid collection entry',()=>{
 expect(ids).toEqual(Object.keys(pool))
 for(const id of ids)expect(roster[id].rarity).toBe(pool[id].rank)
})
it('spends ten tickets exactly as singles across a forced SSR',()=>{
 for(const src of ['normal','cel','tiger'] as const){
  const a=ready()
  a.party={cursor:{...initial(42),normal:46,featured:46},chestSeed:2,book:{}}
  const b=structuredClone(a)
  const ten=recruit(a,src,10,at,42)
  const singles=Array.from({length:10},()=>recruit(b,src,1,at,42).results[0])
  expect(ten.results).toEqual(singles)
  expect(ten.results.some(x=>x.forced)).toBe(true)
  expect(a).toEqual(b)
 }
})
it('keeps both counters and the ticket stream untouched when opening chests',()=>{
 const s=ready()
 recruit(s,'normal',1,at,1)
 const cursor={...s.party!.cursor}
 for(const src of ['chest_sr','chest_ssr'] as const){
  const rank=src==='chest_sr'?'SR':'SSR'
  const results=Array.from({length:7},()=>recruit(s,src,10,at,1)).flatMap(r=>r.results)
  expect(results.every(h=>pool[h.id].rank===rank)).toBe(true)
  expect(s.wallet[src]).toBe(30)
 }
 expect(s.party!.cursor).toEqual(cursor)
 expect(s.wallet.shard).toBe(141-Object.values(s.party!.book).reduce((v,p)=>v+p.stars,0))
 for(const id of ids)expect(s.party!.book[id]?.stars??0).toBeLessThanOrEqual(maxStars(id))
})
it('refuses invalid sources, insufficient funds, fractional counts and shard overflow atomically',()=>{
 const s=ready()
 s.wallet.ticket_gold=0
 s.wallet.shard=Number.MAX_SAFE_INTEGER
 s.party={cursor:initial(),chestSeed:1,book:Object.fromEntries(ids.filter(id=>pool[id].rank==='SR').map(id=>[id,{stars:4,level:1,breaks:[]}]))}
 const old=structuredClone(s)
 for(const run of [()=>recruit(s,'cel',1,at,3),()=>recruit(s,'chest_sr',10,at,3),
 ()=>recruit(s,'normal',1.5,at,3),()=>recruit(s,'bad' as 'normal',1,at,3)]){
  expect(run).toThrow()
  expect(s).toEqual(old)
 }
})
it('replays original result once and restores the earned ticket and summon trail',async()=>{
 const opts={name:'recruit-real',now:()=>at,seed:()=>2372,read:()=>null}
 const p=progress(opts),session=await p.load()
 await session.persist(save([],at,{kind:'training',strength:true,pushups:0,squats:0,abs:0}))
 expect(p.current.value!.wallet.ticket_normal).toBe(1)
 const r=await p.summon('normal',1)
 await expect(p.summon('normal',1)).rejects.toThrow()
 expect(p.current.value!.wallet.ticket_normal).toBe(0)
 const data=await p.archive()
 const {copy}=await unpack(await pack(data),at)
 const operation=copy.operations.find(o=>o.revision===1)!
 const db=await openProgress(opts.name)
 const replay=await commit<Game,never>(db,opts.read,{id:operation.id,revision:1,signature:signature('normal',1,at)},()=>{throw Error('repeat')})
 expect(replay.result).toEqual(r)
 expect(replay.replay).toBe(true)
 db.close()
 const target=progress({...opts,name:'recruit-copy'})
 await target.load();target.close()
 const dest=await openProgress('recruit-copy')
 await install<Game>(dest,opts.read,s=>s.revision===0,copy)
 dest.close()
 const restored=progress({...opts,name:'recruit-copy'})
 await restored.load()
 expect(restored.current.value).toEqual(p.current.value)
 expect((await restored.history()).filter(e=>e.source==='Алтарь')).toHaveLength(1)
 restored.close();p.close()
 copy.current.party!.cursor.normal++
 await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
})

it('preserves shards from old summon receipts before starting red stars',()=>{
 const s=ready()
 for(let i=0;i<3;i++)recruit(s,'chest_ssr',10,at,1,1)
 expect(s.wallet.shard).toBe(20)
 const next=recruit(s,'chest_ssr',1,at,1,2)
 expect(next.version).toBe(2)
 expect(next.results[0]).toMatchObject({shard:false,stars:6})
 expect(s.wallet.shard).toBe(20)
})

it('restores a real five-hero archive for each old receipt version and continues on v3',async()=>{
 for(const v of [1,2] as const){
  const opts={name:'legacy-cast-'+v,now:()=>at,seed:()=>5134,read:()=>null}
  const p=progress(opts),session=await p.load()
  await session.persist(save([],at,{kind:'training',strength:true,pushups:0,squats:0,abs:0}))
  const data=JSON.parse(await p.archive())
  const s=data.current
  const atDraw=s.rates.seed
  const old=recruit(s,'chest_ssr',1,at,atDraw,v)
  expect(old.results[0].id).toBe('cel')
  data.operations.push({revision:s.revision++,id:crypto.randomUUID(),signature:signature('chest_ssr',1,at),result:old})
  const {copy}=await unpack(await pack(JSON.stringify(data)),at)
  expect(copy.current.party).toEqual(s.party)
  const continued=copy.current
  continued.wallet.ticket_normal=10
  const batch=recruit(continued,'normal',10,at,atDraw)
  expect(batch.version).toBe(3)
  expect(continued.party!.book.cel).toBeDefined()
  expect(batch.results.some(x=>!['cel','cat','tiger','fox','wolf'].includes(x.id))).toBe(true)
  old.version=3
  await expect(unpack(await pack(JSON.stringify(data)),at)).rejects.toThrow()
  p.close()
 }
})

it('spends only one confirmed batch from the same profile snapshot and allows the next after refresh',async()=>{
 const opts={name:'altar-same-snapshot',read:()=>null,now:()=>at,seed:()=>42}
 const p=progress(opts)
 try{
  await p.load()
  await p.starter()
  const [first,second]=await Promise.allSettled([p.summon('normal',10),p.summon('normal',10)])
  expect(first.status).toBe('fulfilled')
  expect(second.status).toBe('rejected')
  const {copy}=await unpack(await pack(await p.archive()),at)
  expect(copy.current.wallet.ticket_normal).toBe(10)
  expect(copy.operations).toHaveLength(2)
  const model=ready()
  recruit(model,'normal',10,at,42)
  expect(copy.current.party).toEqual(model.party)
  await p.summon('normal',10)
  recruit(model,'normal',10,at,42)
  expect(p.current.value!.party).toEqual(model.party)
  expect(p.current.value!.wallet.ticket_normal).toBe(0)
  expect((await unpack(await pack(await p.archive()),at)).copy.operations).toHaveLength(3)
 }finally{p.close()}
})

it('keeps a valid queued summon after a refused purchase without advancing the wrong pity counter',async()=>{
 const p=progress({name:'altar-retry',read:()=>null,now:()=>at,seed:()=>42})
 try{
  await p.load()
  await p.starter()
  const [denied,ok]=await Promise.allSettled([p.summon('cel',10),p.summon('normal',1)])
  expect([denied.status,ok.status]).toEqual(['rejected','fulfilled'])
  const model=ready()
  recruit(model,'normal',1,at,42)
  expect(p.current.value!.party).toEqual(model.party)
  expect(p.current.value!.wallet.ticket_normal).toBe(19)
 }finally{p.close()}
})

it('awards one shard per capped copy including a forced SSR and preserves the other banner',()=>{
 const s=ready()
 s.party={cursor:{...initial(7),featured:49,normal:49},chestSeed:2,
  book:Object.fromEntries(ids.map(id=>[id,{stars:maxStars(id),level:1,breaks:[]}]))}
 const before=structuredClone(s.party.book)
 const batch=recruit(s,'cel',10,at,7)
 expect(batch.results[0].forced).toBe(true)
 expect(pool[batch.results[0].id].rank).toBe('SSR')
 expect(batch.results.every(h=>h.shard&&!h.fresh)).toBe(true)
 expect(s.party.book).toEqual(before)
 expect(s.party.cursor.normal).toBe(49)
 expect(s.wallet).toMatchObject({ticket_gold:90,shard:10})
 expect(recruit(s,'normal',1,at,7).results[0].forced).toBe(true)
 expect(s.wallet.shard).toBe(11)
})
