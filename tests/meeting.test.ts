import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {pack,unpack} from '../src/apps/game/archive'
import {save} from '../src/modules/special'
import {respond,terrace} from '../src/modules/bonds'
import {initialGame} from '../src/apps/progress/settle'
import {meet,validateMeeting} from '../src/apps/progress/meeting'
const at=1797997320000
const options=(name:string)=>({name,now:()=>at,seed:()=>48998,read:()=>null})
it('keeps the first meeting independent of tickets, collection and pity',()=>{
 const game=initialGame([],42)
 const old=structuredClone(game)
 meet(game,'lost',at)
 expect(game).toEqual({...old,meeting:{greeting:'lost'}})
 for(const answer of ['curious','lost','promise','free'] as const)
  expect(()=>meet(game,answer,at)).toThrow()
 expect(()=>validateMeeting({meeting:{greeting:'lost',invitation:'promise'}})).toThrow()
})
it('starts at acquaintance and remembers either reply only once',()=>{
 expect(()=>respond(undefined,'promise',true)).toThrow()
 const first=respond(undefined,'curious',true)
 expect(terrace(first).stage).toBe('Знакомство')
 const yes=respond(first,'promise',true),no=respond(first,'free',true)
 expect(terrace(yes).text).not.toBe(terrace(no).text)
 expect(()=>respond(yes,'free',true)).toThrow()
})
it('persists one answer, rejects a competing choice and detects a rewritten memory',async()=>{
 const opts=options('clearing-only'),p=progress(opts)
 await p.load()
 const pair=await Promise.allSettled([p.answer('lost'),p.answer('curious')])
 expect(pair.map(r=>r.status)).toEqual(['fulfilled','rejected'])
 await expect(p.answer('free')).rejects.toThrow()
 expect(await p.history()).toEqual([])
 const {copy}=await unpack(await pack(await p.archive()),at)
 p.close()
 const other=progress(opts)
 await other.load()
 expect(other.current.value!.meeting).toEqual({greeting:'lost'})
 other.close()
 copy.current.meeting!.greeting='curious'
 await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
})
it('replays the terrace answer after earning a chest and obtaining Celestia',async()=>{
 const p=progress(options('clearing-cel')),session=await p.load()
 await p.answer('curious')
 await session.persist(save([],at,{kind:'training',strength:true,pushups:0,squats:0,abs:0}))
 expect((await p.summon('chest_ssr',1)).results[0].id).toBe('cel')
 const before=structuredClone(p.current.value!.party)
 await p.answer('promise')
 expect(p.current.value!.party).toEqual(before)
 const {copy}=await unpack(await pack(await p.archive()),at)
 expect(copy.current.meeting).toEqual({greeting:'curious',invitation:'promise'})
 expect(await p.history()).toHaveLength(2)
 p.close()
})
