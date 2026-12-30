import 'fake-indexeddb/auto'
import {afterEach,expect,it,vi} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {save} from '../src/modules/special'
import {pack,unpack} from '../src/apps/game/archive'
import {openProgress,install} from '../src/apps/progress/storage'
import {connect,includeDescent,restoredGame} from '../src/apps/game/descent'
import {dungeonKey,dungeonOperation,projection,type Request} from '../src/apps/game/dungeon'
import {encode,checkpoint,enter,type Profile} from '../src/modules/dungeon/contract'
import {advance} from '../src/modules/dungeon/battle'
import {layout} from '../src/modules/dungeon/floors'
import {initialGame} from '../src/apps/progress/settle'
const at=1797997320000
const start={kind:'start',hero:'cel',floor:1,fee:0} as const
const open=(name:string)=>progress({name,now:()=>at,read:()=>null,seed:()=>48998})
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})
async function setup(name:string){
 const p=open(name),s=await p.load()
 await s.persist(save([],at,{kind:'training',strength:true,pushups:0,abs:0,squats:0}))
 const {results}=await p.summon('chest_ssr',1)
 return {p,hero:results[0].id as 'cel'|'tiger'}
}
function cleared(p:Profile){
 const f=p.run!.fight
 const fight=advance({...f,enemy:0,gold:f.gold+10,ore:f.ore+2})
 return checkpoint(p,{fight,board:layout(fight.round,fight.seed+fight.round,fight.seed)},at)
}
it('rejects selecting an unowned SSR and charges nothing on a rejected call',()=>{
 const s=initialGame([],1)
 expect(()=>dungeonOperation(s,start,at,'1')).toThrow()
 expect(s.wallet).toEqual({})
 expect(s.dungeon).toBeUndefined()
})
it('replays entry and reward once, verifies archive and grants one daily portal per reached milestone',async()=>{
 const {p,hero}=await setup('depths-main')
 const initial=p.current.value!.wallet
 const act=(request:Request,id:string)=>p.perform(id,dungeonKey(request,at),s=>dungeonOperation(s,request,at,id))
 const key=crypto.randomUUID(),id=crypto.randomUUID()
 await act({...start,hero},key)
 await act({...start,hero},key)
 const state=()=>projection(p.current.value!,at)
 expect(state().starts).toBe(1)
 const run=cleared(cleared(state()))
 const end={kind:'end',key,snapshot:encode(run),abandon:true} as const
 await act(end,id);await act(end,id)
 await expect(act(end,crypto.randomUUID())).rejects.toThrow()
 expect(p.current.value!.wallet).toMatchObject({gold:initial.gold!+20,ore:4,portal3:1})
 const second=crypto.randomUUID()
 await act({...start,hero,fee:100},second)
 await act({...end,key:second,snapshot:encode(cleared(cleared(state())))},crypto.randomUUID())
 expect(p.current.value!.wallet.portal3).toBe(1)
 const crystals=state().crystals
 await act({...start,hero,floor:3},crypto.randomUUID())
 expect(state()).toMatchObject({crystals,used:2,inventory:{3:0},run:{fight:{round:2,gold:0,ore:0}}})
 expect((await unpack(await pack(await p.archive()),at)).copy.current.wallet).toEqual(p.current.value!.wallet)
 p.close()
})
it('retains an active local board in full backups and settles a crash before the payout only once',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(at)
 const files=new Map<string,string>()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>files.get(k)??null,setItem:(k:string,v:string)=>files.set(k,v),removeItem:(k:string)=>files.delete(k)})
 const {p,hero}=await setup('depths-crash')
 const host=await connect(p,()=>{})
 const first=await host.start(hero,1,0)
 const next=cleared(first)
 host.record(next,next.run!,false,at)
 const archive=await unpack(await pack(includeDescent(await p.archive())),at)
 expect(archive.copy.current.dungeon!.resume).toBeTruthy()
 const key='idle2.game.dungeon.'+p.current.value!.dungeon!.key
 const frame=JSON.parse(files.get(key)!)
 files.set(key,JSON.stringify({...frame,done:true,abandon:true}))
 const gold=p.current.value!.wallet.gold!
 p.close()
 const q=open('depths-crash');await q.load()
 const recovered=await connect(q,()=>{})
 expect(recovered.profile.run).toBeNull()
 expect(recovered.profile.gold).toBe(gold+10)
 expect((await connect(q,()=>{})).profile.gold).toBe(gold+10)
 expect(files.has(key)).toBe(false)
 q.close()
})
it.each(['win','loss'])('commits terminal %s snapshots and restores the ledger',async kind=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(at)
 const files=new Map<string,string>()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>files.get(k)??null,setItem:(k:string,v:string)=>files.set(k,v),removeItem:(k:string)=>files.delete(k)})
 const {p,hero}=await setup('depths-'+kind)
 const host=await connect(p,()=>{})
 const a=await host.start(hero,1,0)
 const win=kind==='win'
 const f={...a.run!.fight,round:win?99:8,enemy:win?0:10,hp:win?50:0,remaining:win?55000:0,
  rule:win?'venom' as const:undefined,gold:81,ore:57,banked:60,bankedOre:30}
 const run={fight:f,board:layout(f.round,f.seed+f.round,f.seed)}
 const end=checkpoint(a,run,at)
 const paid=await host.record(end,run,false,at)
 expect(paid).toMatchObject({wins:win?1:0,gold:a.gold+(win?81:60),ore:win?57:30,run:null})
 expect((await unpack(await pack(await p.archive()),at)).copy.current.wallet).toEqual(p.current.value!.wallet)
 p.close()
})
it('plays solo on a fresh account and restores the same paid state without granting a heroine',async()=>{
 const p=open('fresh-solo')
 await p.load()
 const id=crypto.randomUUID(),r={...start,hero:'solo'} as const
 await p.perform(id,dungeonKey(r,at),s=>dungeonOperation(s,r,at,id))
 const restored=(await unpack(await pack(await p.archive()),at)).copy.current
 expect(restored.party).toBeUndefined()
 const solo=projection(restored,at)
 expect(solo).toMatchObject({crystals:0,used:1,run:{fight:{hero:'solo'}}})
 const next=cleared(cleared(solo))
 const end={kind:'end',key:id,snapshot:encode(next),abandon:true} as const
 const finish=crypto.randomUUID()
 await p.perform(finish,dungeonKey(end,at),s=>dungeonOperation(s,end,at,finish))
 expect(p.current.value!.wallet).toMatchObject({gold:20,ore:4,portal3:1})
 expect((await p.history())[0].info).toContain('Без героини')
 await unpack(await pack(await p.archive()),at)
 p.close()
})
it('replays an archived V1.0.1 victory on floor 20 without reopening its payout',async()=>{
 const p=open('legacy-20')
 await p.load()
 const id=crypto.randomUUID(),r={...start,hero:'solo'} as const
 await p.perform(id,dungeonKey(r,at),s=>dungeonOperation(s,r,at,id))
 const a=projection(p.current.value!,at)
 const run={fight:{...a.run!.fight,round:19,enemy:0,rule:'spores' as const,gold:77},board:layout(19,62,43)}
 const snap={...a,run,best:20,wins:1,carry:0,gold:0,ore:0,inventory:{3:0,7:0,11:0}}
 const end={kind:'end',key:id,snapshot:encode(snap),abandon:false} as const
 const finish=crypto.randomUUID()
 await p.perform(finish,dungeonKey(end,at),s=>dungeonOperation(s,end,at,finish))
 const copy=(await unpack(await pack(await p.archive()),at)).copy
 expect(projection(copy.current,at)).toMatchObject({gold:77,best:20,wins:1,run:null})
 p.close()
})

it('replays an archived V1.2.4 victory on floor 30 without reopening its payout',async()=>{
 const p=open('legacy-30')
 await p.load()
 const id=crypto.randomUUID(),r={...start,modern:true,hero:'solo'} as const
 await p.perform(id,dungeonKey(r,at),s=>dungeonOperation(s,r,at,id))
 const a=projection(p.current.value!,at)
 const run={fight:{...a.run!.fight,round:29,enemy:0,rule:'venom' as const,gold:77},board:layout(29,72,43)}
 const snap={...a,run,best:30,wins:1,carry:0,gold:0,ore:0,inventory:{3:0,7:0,11:0}}
 const end={kind:'end',key:id,snapshot:encode(snap),abandon:false} as const
 const finish=crypto.randomUUID()
 await p.perform(finish,dungeonKey(end,at),s=>dungeonOperation(s,end,at,finish))
 const copy=(await unpack(await pack(await p.archive()),at)).copy
 expect(projection(copy.current,at)).toMatchObject({gold:77,best:30,wins:1,run:null})
 p.close()
})
it('replays earned tree XP, an upgrade and one paid refund in the same archive',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(at)
 const files=new Map<string,string>()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>files.get(k)??null,setItem:(k:string,v:string)=>files.set(k,v),removeItem:(k:string)=>files.delete(k)})
 const {p}=await setup('tree-archive')
 const host=await connect(p,()=>{})
 const a=await host.start('solo',1,0)
 const f={...a.run!.fight,round:4,enemy:0}
 const run={fight:f,board:layout(f.round,f.seed+f.round,f.seed)}
 const b=await host.record(checkpoint(a,run,at,true),run,true,at)
 expect(b?.xp).toBe(50)
 const c=await host.edit({kind:'tree',index:0,reset:false,fee:0,expected:'[50,{}]'})
 expect(c.build).toEqual({sword:1})
 const d=await host.edit({kind:'tree',index:0,reset:true,fee:100,expected:'[50,{"sword":1}]'})
 const copy=(await unpack(await pack(await p.archive()),at)).copy
 expect(projection(copy.current,at)).toMatchObject({build:{},xp:50,crystals:c.crystals-100})
 expect(d.crystals).toBe(c.crystals-100)
 p.close()
})

it('replays house staff, relic and the shared forge and dungeon ore balance together',async()=>{
 const p=progress({name:'integrated-depths',now:()=>at,read:()=>null,seed:()=>8533})
 const session=await p.load()
 try{
  await session.persist(save([],at,{kind:'training',strength:false,pushups:62500,squats:0,abs:0}))
  for(let i=0;i<20;i++)await p.summon('ssr01',1)
  await p.building('build')
  await p.building('assign','ssr01')
  await p.relic('ssr01','awaken')
  await p.smithing({kind:'build'})
  const act=(r:Request,id:string)=>p.perform(id,dungeonKey(r,at),s=>dungeonOperation(s,r,at,id))
  const key=crypto.randomUUID()
  await act({...start,hero:'solo',modern:true,campaign:true,tree:true},key)
  const run=cleared(projection(p.current.value!,at))
  await act({kind:'end',key,snapshot:encode(run),abandon:true},crypto.randomUUID())
  const {copy}=await unpack(await pack(await p.archive()),at)
  expect(copy.current).toMatchObject({house:{staff:['ssr01']},party:{book:{ssr01:{relic:'equipped'}}},wallet:{ore:102},dungeon:{key:''}})
 }finally{p.close()}
})

it.each([true,false])('isolates restored descent from stale local moves (saved board: %s)',async saved=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(at)
 const files=new Map<string,string>()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>files.get(k)??null,setItem:(k:string,v:string)=>files.set(k,v),removeItem:(k:string)=>files.delete(k)})
 const name='restore-depths-'+saved
 const p=open(name);await p.load()
 const host=await connect(p,()=>{})
 const first=await host.start('solo',1,0)
 const point=saved?cleared(first):first
 if(saved)host.record(point,point.run!,false,at)
 const {copy}=await unpack(await pack(includeDescent(await p.archive())),at)
 const later=cleared(point)
 host.record(later,later.run!,false,at)
 await p.reset()
 p.close()
 const db=await openProgress(name)
 try{await install(db,()=>null,s=>s.revision===0,{...copy,current:restoredGame(copy.current)})}
 finally{db.close()}
 const q=open(name);await q.load()
 try{
  const loaded=await connect(q,()=>{})
  expect(loaded.profile.run!.fight.round).toBe(point.run!.fight.round)
  const next=cleared(loaded.profile)
  loaded.record(next,next.run!,false,at)
  expect((await connect(q,()=>{})).profile.run!.fight.round).toBe(next.run!.fight.round)
  const exported=await unpack(await pack(includeDescent(await q.archive())),at)
  expect(exported.copy.current.dungeon?.localSlot).toBeUndefined()
  expect(exported.copy.current.dungeon?.resume).toBeTruthy()
 }finally{q.close()}
})
