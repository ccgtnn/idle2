import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {plan,train} from '../src/apps/progress/training'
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
it('stops at every star cap and opens level 100 only after the last breakthrough',()=>{
 for(const id of ids)for(let stars=1;stars<=maxStars(id);stars++){
  const s=ready(id,stars)
  for(let i=0;i<115;i++){
   const p=s.party.book[id]!
   if(!plan(id,p,1))break
   const r=train(s,id,1,at)
   if(r.kind==='break'&&r.from===95){
    expect(cap(p)).toBe(95)
    expect(cap(s.party.book[id]!)).toBe(100)
   }
  }
  expect(s.party.book[id]!.level).toBe([0,35,50,65,80,100][stars])
  const old=structuredClone(s)
  expect(()=>train(s,id,1,at)).toThrow()
  expect(s).toEqual(old)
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
