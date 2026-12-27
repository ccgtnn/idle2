import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {pack,unpack} from '../src/apps/game/archive'
import {save} from '../src/modules/special'
import {openProgress,install} from '../src/apps/progress/storage'
import type {Game} from '../src/apps/progress/settle'
import {castIds} from '../src/core/cast'

const at=1797997320000
const options=(name:string)=>({name,now:()=>at,seed:()=>48998,read:()=>null})
const amounts={ticket_normal:20,gold:11000,xp:16000}
it('funds two ordinary ten-pulls and five heroes to level ten, without diary events',async()=>{
 const p=progress(options('starter-team'))
 await p.load()
 expect(p.current.value!.revision).toBe(0)
 const before=structuredClone(p.current.value!.rates)
 const receipt=await p.starter()
 expect(p.current.value!.wallet).toEqual(amounts)
 expect(p.current.value!.rates).toEqual(before)
 expect(p.current.value!.party).toBeUndefined()
 for(let i=0;i<2;i++)expect((await p.summon('normal',10)).results).toHaveLength(10)
 await expect(p.summon('normal',1)).rejects.toThrow()
 const ids=castIds.filter(id=>p.current.value!.party!.book[id]).slice(0,5)
 expect(ids).toHaveLength(5)
 for(const id of ids){
  for(let i=1;i<10;i++)await p.improve(id)
  expect(p.current.value!.party!.book[id]!.level).toBe(10)
 }
 const spent=structuredClone(p.current.value)
 expect(spent!.wallet).toMatchObject({gold:660,xp:625})
 expect(await p.starter()).toEqual(receipt)
 expect(p.current.value).toEqual(spent)
 const {copy}=await unpack(await pack(await p.archive()),at)
 p.close()
 const opts=options('starter-restored')
 const other=progress(opts)
 await other.load()
 const db=await openProgress(opts.name)
 await install<Game>(db,opts.read,s=>s.revision===0,copy)
 db.close()
 other.close()
 const restored=progress(opts)
 await restored.load()
 await restored.starter()
 expect(restored.current.value).toEqual(spent)
 restored.close()
})
it('credits a legacy profile once across tabs, keeping its balance, roster and pity',async()=>{
 const opts=options('starter-tabs')
 const a=progress(opts),b=progress({...opts,now:()=>at+5})
 const session=await a.load()
 await session.persist(save([],at,{kind:'training',strength:true,pushups:0,squats:0,abs:0}))
 await a.summon('chest_ssr',1)
 const old=(await unpack(await pack(await a.archive()),at)).copy.current
 await b.load()
 const [first,second]=await Promise.all([a.starter(),b.starter()])
 expect(first).toEqual(second)
 expect(a.current.value).toEqual(b.current.value)
 expect(a.current.value!.party).toEqual(old.party)
 expect(a.current.value!.wallet).toEqual({...old.wallet,ticket_normal:20,gold:old.wallet.gold!+11000,xp:old.wallet.xp!+16000})
 expect((await a.history()).filter(r=>r.title==='Стартовый подарок')).toHaveLength(1)
 const {copy}=await unpack(await pack(await a.archive()),at+10)
 a.close()
 b.close()
 delete copy.current.starterClaimed
 await expect(unpack(await pack(JSON.stringify(copy)),at+10)).rejects.toThrow()
 copy.current.starterClaimed=true
 const op=copy.operations.find(r=>r.id==='starter-v1')!
 if(!Array.isArray(op.result)&&op.result.type==='starter')op.result.amounts.ticket_normal=40
 copy.current.wallet.ticket_normal=40
 await expect(unpack(await pack(JSON.stringify(copy)),at+10)).rejects.toThrow()
})
