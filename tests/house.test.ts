import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {manage,pending,type Holding} from '../src/apps/progress/house'
import {pack,unpack} from '../src/apps/game/archive'
import {progress} from '../src/apps/progress/session'
import {openProgress,migrate,commit,snapshot,install} from '../src/apps/progress/storage'
import {initialGame,type Game} from '../src/apps/progress/settle'
import {save} from '../src/modules/special'
const hour=3600000,t=1797997320000
const fresh=():Holding=>({wallet:{}})
it('starts empty, no retroactive production, blocks repeat and rollback',()=>{
 const s=fresh()
 expect(()=>manage(s,'collect',t)).toThrow()
 manage(s,'build',t)
 expect(()=>manage(s,'build',t)).toThrow()
 expect(()=>manage(s,'collect',t-1)).toThrow()
 expect(()=>manage(s,'upgrade',t+4*hour-1)).toThrow()
 expect(s.wallet).toEqual({})
 const r=manage(s,'upgrade',t+4*hour)
 expect(r.earned).toEqual({gold:480,wood:40})
 expect(s.wallet).toEqual({gold:0,wood:0})
 expect(()=>manage(s,'upgrade',t+10*hour)).toThrow()
})
it('keeps fractions across rate changes and clips one year to 168h',()=>{
 const s=fresh();manage(s,'build',t)
 manage(s,'upgrade',t+4*hour+hour/20)
 manage(s,'collect',t+5*hour+hour/20)
 expect(s.wallet).toEqual({gold:156,wood:13})
 const later=t+365*24*hour
 expect(manage(s,'collect',later).earned).toEqual({gold:25200,wood:2100})
 expect(pending(s.house!,later).gold).toBe(0)
})
it.each([1,2])('matches a week in one claim and 10080 claims (level %i)',level=>{
 const s=fresh();manage(s,'build',t-4*hour)
 if(level===2)manage(s,'upgrade',t);else manage(s,'collect',t)
 const b=structuredClone(s)
 for(let i=1;i<=10080;i++)manage(s,'collect',t+60000*i)
 manage(b,'collect',t+168*hour);expect(b).toEqual(s)
})
it('serializes two tabs, replay and aborted write',async()=>{
 const db=await openProgress('competition'),other=await openProgress('competition')
 const read=()=>null
 await migrate(db,read,()=>initialGame([],1),()=>{})
 const build=(storage:IDBDatabase,id:string)=>commit(storage,read,{id,signature:id,revision:0},(s:Game)=>manage(s,'build',t))
 const a=await Promise.allSettled([build(db,'A'),build(other,'B')])
 expect(a.filter(x=>x.status==='fulfilled')).toHaveLength(1)
 expect((await build(db,a[0].status==='fulfilled'?'A':'B')).replay).toBe(true)
 await expect(commit(db,read,{id:'C',signature:'C',revision:1},(s:Game)=>{manage(s,'upgrade',t+4*hour);throw Error('abort')})).rejects.toThrow()
 expect((await snapshot<Game>(db)).current.house?.level).toBe(1)
 db.close();other.close()
})
it('restores v081 and mixed operations, rejects altered income even with a new checksum',async()=>{
 let at=t
 const open=()=>progress({name:'house-archive',read:()=>null,now:()=>at,seed:()=>1})
 const p=open();const session=await p.load()
 expect(await session.persist(save([],at,{kind:'training',strength:true,pushups:0,abs:0,squats:0}))).toBe('')
 const old=await unpack(await pack(await p.archive()),at)
 expect(old.copy.current.house).toBeUndefined()
 await p.building('build');await p.building('upgrade')
 at+=hour;await p.building('collect')
 const text=await p.archive()
 const {copy}=await unpack(await pack(text),at)
 const db=await openProgress('house-copy')
 await migrate(db,()=>null,()=>initialGame([],1),()=>{})
 await install<Game>(db,()=>null,s=>!s.revision,copy)
 expect((await snapshot<Game>(db)).current).toEqual(copy.current)
 db.close();p.close()
 const again=open();await again.load()
 expect(again.current.value).toEqual(copy.current)
 again.close()
 copy.current.wallet.gold!++
 await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
})
