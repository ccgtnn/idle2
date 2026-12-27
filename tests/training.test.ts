import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {plan,preview,train} from '../src/apps/progress/training'
import {progress} from '../src/apps/progress/session'
import {pack,unpack} from '../src/apps/game/archive'
import {ids,start,maxStars,cap,stats,type Id} from '../src/modules/heroes'
import {initial} from '../src/modules/summon'
import {save} from '../src/modules/special'
import type {Party} from '../src/apps/progress/recruit'

const at=1797997320000
function ready(id:Id,stars=1){
 const party:Party={cursor:initial(),chestSeed:1,book:{[id]:{...start(),stars}}}
 return {party,wallet:{gold:1e7,xp:1e7,essence:1e7}}
}
it('charges the shown price by chapter and spends essence only for breakthroughs',()=>{
 const s=ready('cat')
 expect(plan('cat',start(),2)?.cost).toEqual({xp:298,gold:201})
 const r=train(s,'cat',1,at)
 expect(r.cost).toEqual({xp:279,gold:188})
 expect(s.wallet).toEqual({gold:1e7-188,xp:1e7-279,essence:1e7})
 expect(stats('cat',s.party.book.cat!)[0]).toBeGreaterThan(stats('cat',start())[0])
 for(let i=2;i<10;i++)train(s,'cat',1,at)
 expect(train(s,'cat',1,at).cost).toEqual({essence:373})
 expect(s.party.book.cat).toEqual({level:10,stars:1,breaks:[10]})
 expect(train(s,'cat',1,at).to).toBe(11)
})
it('rejects locked heroes, insufficient funds and a missing breakthrough payment atomically',()=>{
 const s=ready('cel')
 s.wallet.gold=187
 const old=structuredClone(s)
 expect(()=>train(s,'cat',1,at)).toThrow()
 expect(()=>train(s,'cel',1,at)).toThrow()
 expect(s).toEqual(old)
 s.party.book.cel!.level=10
 s.wallet.essence=372
 const before=structuredClone(s)
 expect(()=>train(s,'cel',1,at)).toThrow()
 expect(s).toEqual(before)
})
it('continues through red and special stars without an infinite price or preview',()=>{
 const s=ready('cel',5)
 s.wallet={gold:1e15,xp:1e15,essence:1e15}
 const hero=()=>s.party.book.cel!
 for(const [stars,limit] of [[5,150],[6,180],[7,210],[8,240],[9,270],[10,300],[11,1200],[18,1500]]){
  hero().stars=stars
  while(hero().level<limit)train(s,'cel',1,at)
  expect(cap(hero())).toBe(stars<11?limit:Infinity)
  expect(!!plan('cel',hero(),1)).toBe(stars>10)
  expect(hero().breaks.length).toBeLessThanOrEqual(11)
 }
})
it('guards double taps, logs costs, reloads and verifies archive replay after a real summon',async()=>{
 const opts={name:'level-flow',now:()=>at,seed:()=>2372,read:()=>null}
 const p=progress(opts),session=await p.load()
 await session.persist(save([],at,{kind:'training',strength:true,pushups:0,squats:0,abs:0}))
 const id=(await p.summon('normal',1)).results[0].id
 const pair=await Promise.allSettled([p.improve(id),p.improve(id)])
 expect(pair.map(r=>r.status)).toEqual(['fulfilled','rejected'])
 expect((await p.history())[0]).toMatchObject({source:'Прокачка',cost:{gold:188,xp:279}})
 const {copy}=await unpack(await pack(await p.archive()),at)
 p.close()
 const next=progress(opts)
 await next.load()
 expect(next.current.value).toEqual(copy.current)
 expect(next.current.value!.party!.book[id]!.level).toBe(2)
 next.close()
 copy.current.party!.book[id]!.level=3
 await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
})

it('quotes the sum of individually rounded levels, capped at the next break or star limit',()=>{
 for(const n of [5,10,'max'] as const){
  const batch=ready('cel'),singles=ready('cel')
  const quote=preview('cel',batch.party.book.cel!,3,batch.wallet,n)!
  const target=n===5?6:10
  for(let i=1;i<target;i++)train(singles,'cel',3,at)
  expect(train(batch,'cel',3,at,n)).toMatchObject({version:2,quantity:n,from:1,to:target,cost:quote.cost})
  expect(batch).toEqual(singles)
 }
 const s=ready('cel')
 expect(train(s,'cel',1,at,10).cost).toEqual({xp:3075,gold:2068})
 const before=structuredClone(s)
 expect(()=>train(s,'cel',1,at,'max')).toThrow()
 expect(s).toEqual(before)
 expect(train(s,'cel',1,at)).toMatchObject({version:1,kind:'break',cost:{essence:373}})
 expect(train(s,'cel',1,at,'max').to).toBe(20)
 while(s.party.book.cel!.level<32)train(s,'cel',1,at)
 expect(train(s,'cel',1,at,5).to).toBe(35)
 expect(preview('cel',s.party.book.cel!,1,s.wallet,'max')).toBeUndefined()
})
it('honours the extra breakthrough at 95 and clears paid milestones beyond 100',()=>{
 const s=ready('cel',5)
 while(s.party.book.cel!.level<91)train(s,'cel',1,at)
 for(const level of [95,100,110]){
  expect(train(s,'cel',1,at,'max').to).toBe(level)
  expect(train(s,'cel',1,at).kind).toBe('break')
 }
 expect(s.party.book.cel!.breaks).not.toContain(100)
})
it('limits Max by either currency and never partially spends for fixed quantities',()=>{
 for(const wallet of [{xp:572,gold:9999},{xp:9999,gold:385}]){
  const s={...ready('cel'),wallet}
  const before=structuredClone(s)
  expect(()=>train(s,'cel',1,at,5)).toThrow()
  expect(()=>train(s,'cel',1,at,2 as 5)).toThrow()
  expect(s).toEqual(before)
  expect(train(s,'cel',1,at,'max')).toMatchObject({from:1,to:3,cost:{xp:572,gold:385}})
  const after=structuredClone(s)
  expect(()=>train(s,'cel',1,at,'max')).toThrow()
  expect(s).toEqual(after)
 }
})
it('replays mixed training versions and rejects edited batch costs',async()=>{
 const opts={name:'bulk-level-flow',now:()=>at,seed:()=>2372,read:()=>null}
 const p=progress(opts)
 await p.load()
 await p.starter()
 const id=(await p.summon('normal',1)).results[0].id
 await p.improve(id)
 const pair=await Promise.allSettled([p.improve(id,5),p.improve(id,5)])
 expect(pair.map(r=>r.status)).toEqual(['fulfilled','rejected'])
 expect(await p.improve(id,'max')).toMatchObject({from:7,to:10})
 const {copy}=await unpack(await pack(await p.archive()),at)
 p.close()
 const next=progress(opts)
 await next.load()
 expect(next.current.value).toEqual(copy.current)
 next.close()
 const batches=copy.operations.map(o=>o.result).filter(r=>!Array.isArray(r)&&r.type==='train'&&r.version===2)
 expect(batches).toHaveLength(2)
 const r=batches[0]
 if(Array.isArray(r)||r.type!=='train')throw Error()
 r.cost.gold=1
 await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
})
