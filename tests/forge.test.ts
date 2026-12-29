import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {smith,oreReady,recipe,validateForge,type Forge} from '../src/apps/progress/forge'
import {equipped,bonus,start,stats,worn,levelCap,unlock,nextExtra,setProgress,loadoutBonus,bestFree,type GearSet,type Gear} from '../src/modules/heroes'
import {initial} from '../src/modules/summon'
import {Unit,validate} from '../src/modules/battle'
import {progress} from '../src/apps/progress/session'
import {challenge,win} from '../src/apps/game/expedition/river'
import {arrange,teamOf,strength} from '../src/apps/game/expedition/formation'
import {pack,unpack} from '../src/apps/game/archive'
import type {Wallet} from '../src/modules/inventory/wallet'
const at=1797997320000
const build=()=>{
 const s={wallet:{gold:1000000} as Wallet,party:{cursor:initial(7),chestSeed:2,book:{cel:start(),tiger:start()}},forge:undefined as Forge|undefined}
 smith(s,{kind:'build'},at)
 return s
}
const craft={kind:'craft',count:1,tier:0,slot:0} as const
it('opens once, carries partial mining intervals, caps idle ore and refuses rollback',()=>{
 const s=build(),t=at+185000
 expect(()=>smith(s,{kind:'build'},at)).toThrow()
 expect(()=>smith(s,{kind:'mine'},at)).toThrow()
 expect(smith(s,{kind:'mine'},t).amounts).toEqual({ore:1})
 expect(oreReady(s.forge!,t+175000)).toBe(1)
 expect(()=>smith(s,{kind:'mine'},at)).toThrow()
 expect(smith(s,{kind:'mine'},at+86400000*3).amounts.ore).toBe(480)
 expect(oreReady(s.forge!,at+86400000*3)).toBe(0)
})
it('reserves one batch atomically, settles offline only once, charges no failed recipe',()=>{
 const s=build(),copy=structuredClone(s)
 for(const action of [{...craft,tier:1},{...craft,count:2},{...craft,slot:5},{...craft,count:-1}]){
  expect(()=>smith(s,action,at)).toThrow()
  expect(s).toEqual(copy)
 }
 expect(smith(s,craft,at).cost).toEqual({ore:100,gold:200})
 expect(()=>smith(s,craft,at)).toThrow()
 expect(()=>smith(s,{kind:'collect'},at+7999)).toThrow()
 smith(s,{kind:'collect'},at+8000)
 expect(()=>smith(s,{kind:'collect'},at+8000)).toThrow()
 expect(s.forge!.items).toHaveLength(1)
})
it('respects ownership, supports replacement and protects worn items from salvage',()=>{
 const s=build()
 s.wallet.ore=3000
 smith(s,{...craft,count:3},at)
 const t=at+24000
 smith(s,{kind:'collect'},t)
 smith(s,{kind:'equip',hero:'cel',id:1},t)
 expect(()=>smith(s,{kind:'equip',hero:'tiger',id:1},t)).toThrow()
 expect(()=>smith(s,{kind:'salvage',id:1},t)).toThrow()
 smith(s,{kind:'equip',hero:'cel',id:2},t)
 smith(s,{kind:'equip',hero:'tiger',id:1},t)
 smith(s,{kind:'improve',id:1},t)
 expect(()=>smith(s,{kind:'best',hero:'cel'},t)).toThrow()
 smith(s,{kind:'improve',id:3},t)
 smith(s,{kind:'best',hero:'cel'},t)
 expect(worn(s.forge!.items,'cel',0)?.id).toBe(3)
 expect(worn(s.forge!.items,'tiger',0)?.id).toBe(1)
 smith(s,{kind:'remove',id:3},t)
 expect(smith(s,{kind:'salvage',id:3},t).amounts.ore).toBe(40)
 expect(()=>smith(s,{kind:'salvage',id:3},t)).toThrow()
})
it('unlocks six rarities, smelts ore and reworks the extra stat without losing the main one',()=>{
 const s=build()
 s.wallet.ore=1000000
 for(const [tier,level] of unlock.entries()){
  if(tier)expect(()=>recipe(level-1,{...craft,tier})).toThrow()
  expect(recipe(level,{...craft,tier}).cost.ore).toBeGreaterThan(0)
 }
 smith(s,craft,at)
 const t=at+8000
 smith(s,{kind:'collect'},t)
 for(let i=1;i<levelCap(0);i++)smith(s,{kind:'improve',id:1},t)
 expect(()=>smith(s,{kind:'improve',id:1},t)).toThrow()
 expect(()=>smith(s,{kind:'promote',id:1},t)).toThrow()
 for(let i=1;i<5;i++)smith(s,{kind:'expand'},t)
 smith(s,{...craft,slot:4},t)
 const end=s.forge!.queue!.ready
 smith(s,{kind:'collect'},end)
 smith(s,{kind:'promote',id:1},end)
 const before=bonus(s.forge!.items[0])
 expect(s.wallet.ingot).toBe(0)
 smith(s,{kind:'reforge',id:1},end)
 const after=bonus(s.forge!.items[0])
 expect(after).not.toEqual(before)
 expect(after[1]).toBe(before[1])
})
it('uses all four bonuses once in the hero sheet, squad strength and combat',()=>{
 const s=build()
 const items:Gear[]=[0,1,2,3].map(slot=>({slot,id:slot+1,tier:0,level:1,extra:slot===0?0:1,owner:'cel'}))
 const slots=['cel',null,null,null,null] as const
 const team=teamOf(s.party.book,[...slots],items)
 const plain=teamOf(s.party.book,[...slots])
 expect(strength(team)).toBeGreaterThan(strength(plain))
 const unit=new Unit(team[0]!,0,0)
 expect([unit.max,unit.atk,unit.def,unit.speed]).toEqual(stats('cel',start(),equipped(items,'cel')))
 expect(team[0]!.gear).toEqual([30,30,30,15])
 const bad=challenge(1,team,false)
 bad.teams[0][0]!.gear![0]=9999
 expect(()=>validate(bad)).toThrow()
 expect(()=>win({...s,maxReachedChapter:1},1,bad,at)).toThrow()
})
it('rejects duplicate IDs, unknown heroes, duplicate slots and invalid levels',()=>{
 const s=build()
 smith(s,craft,at)
 smith(s,{kind:'collect'},at+8000)
 const f=s.forge!,a=f.items[0]
 for(const item of [{...a},{...a,id:2,level:7},{...a,id:2,owner:'absent'},{...a,id:2,owner:'cel'}]){
  expect(()=>validateForge({...s,forge:{...f,last:2,items:[{...a,owner:'cel'},item as Gear]}})).toThrow()
 }
})
it('replays orders, historical loadouts and actions across restart, refuses tampered gear, resets',async()=>{
 let now=at
 const opts={name:'forge-test',seed:()=>48998,read:()=>null,now:()=>now,win}
 let p=progress(opts)
 await p.load();await p.starter();await p.summon('normal',10)
 const old=await p.archive()
 expect((await unpack(await pack(old),now)).copy.current.forge).toBeUndefined()
 await p.smithing({kind:'build'})
 await p.smithing(craft)
 p.close()
 now+=15000
 p=progress(opts);await p.load()
 const results=await Promise.allSettled([p.smithing({kind:'collect'}),p.smithing({kind:'collect'})])
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1)
 const book=p.current.value!.party!.book,slots=arrange(book),hero=slots.find(Boolean)!
 await p.smithing({kind:'equip',hero,id:1})
 const input=challenge(1,teamOf(book,slots,p.current.value!.forge!.items),false)
 await p.victory(1,input)
 await p.smithing({kind:'remove',id:1});await p.smithing({kind:'salvage',id:1})
 const text=await p.archive()
 expect((await unpack(await pack(text),now)).copy.current).toEqual(p.current.value)
 const fake=JSON.parse(text);fake.current.forge.last=99
 await expect(unpack(await pack(JSON.stringify(fake)),now)).rejects.toThrow()
 await p.reset()
 expect(p.current.value!.forge).toBeUndefined()
 expect(p.current.value!.wallet.ore).toBeUndefined()
 p.close()
})
it('keeps the fourth slot and its speed bonus when reading a legacy forge archive',async()=>{
 let now=at
 const p=progress({name:'bracelet-legacy',seed:()=>48998,read:()=>null,now:()=>now})
 await p.load()
 try{
  await p.starter()
  const hero=(await p.summon('normal',1)).results[0].id
  await p.smithing({kind:'build'})
  await p.smithing({...craft,slot:3})
  now+=5400000
  await p.smithing({kind:'collect'})
  await p.smithing({kind:'mine'})
  await p.smithing({kind:'equip',hero,id:1})
  await p.smithing({kind:'improve',id:1})
  const archive=await p.archive()
  expect(archive).toContain('Браслет · ур. 2 №1')
  const legacy=archive.replaceAll('Браслет · ','Сапоги · ')
  const {copy}=await unpack(await pack(legacy),now)
  expect(copy.current.forge).toEqual(p.current.value!.forge)
  expect(equipped(copy.current.forge!.items,hero)).toEqual([0,0,0,17])
  await expect(unpack(await pack(legacy.replace('Сапоги · ур. 2','Сапоги · ур. 3')),now)).rejects.toThrow()
 }finally{p.close()}
})

it('activates cumulative two- and four-piece bonuses only for distinct equipped slots',()=>{
 const items:Gear[]=[0,1,2,3].map(slot=>({slot,id:slot+1,tier:0,level:1,extra:nextExtra(slot,0),set:'blade',owner:'cel'}))
 expect(equipped(items.slice(0,1),'cel')).toEqual([0,30,0,0])
 expect(equipped(items.slice(0,2),'cel')).toEqual([0,60,30,0])
 expect(equipped(items.slice(0,3),'cel')).toEqual([30,60,30,0])
 expect(equipped(items,'cel')).toEqual([30,110,30,15])
 expect(equipped(items,'tiger')).toBeUndefined()
 items[2].set='storm';items[3].set='storm'
 expect(equipped(items,'cel')).toEqual([30,60,30,30])
 items[3].owner='tiger'
 expect(equipped(items,'cel')).toEqual([30,60,30,0])
 expect(setProgress(items,'cel')).toEqual([{id:'bastion',count:0},{id:'blade',count:2},{id:'storm',count:1}])
 // A duplicate slot cannot activate a threshold even in a preview/draft loadout.
 expect(loadoutBonus([items[0],{...items[0],id:5}])).toEqual([0,60,0,0])
})

it('crafts a chosen set without a price change, and attunes legacy equipment once',()=>{
 const s=build()
 const chosen={...craft,set:'blade'} as const
 expect(recipe(1,chosen)).toEqual(recipe(1,craft))
 expect(()=>recipe(1,{...chosen,slot:4})).toThrow()
 expect(()=>recipe(1,{...chosen,set:'bad' as GearSet})).toThrow()
 s.wallet.ore=1000
 smith(s,craft,at)
 let t=s.forge!.queue!.ready
 smith(s,{kind:'collect'},t)
 expect(s.forge!.items[0].set).toBeUndefined()
 smith(s,{...chosen,slot:1},t)
 expect(s.forge!.queue!.set).toBe('blade')
 t=s.forge!.queue!.ready
 smith(s,{kind:'collect'},t)
 expect(s.forge!.items[1].set).toBe('blade')
 const before=structuredClone(s.wallet)
 const old=structuredClone(s.forge!.items[0])
 const receipt=smith(s,{kind:'attune',id:1,set:'blade'},t)
 expect(receipt.amounts).toEqual({});expect(receipt.cost).toEqual({})
 expect(s.wallet).toEqual(before)
 expect(s.forge!.items[0]).toEqual({...old,set:'blade'})
 const copy=structuredClone(s)
 expect(()=>smith(s,{kind:'attune',id:1,set:'storm'},t)).toThrow()
 expect(()=>smith(s,{kind:'attune',id:2,set:'storm'},t)).toThrow()
 expect(s).toEqual(copy)
 expect(()=>validateForge({...s,forge:{...s.forge!,items:[{...old,set:'bad' as GearSet}]}})).toThrow()
})

it('auto-selects with set bonuses and never takes someone else’s equipment',()=>{
 const items:Gear[]=[0,1,2,3].map(slot=>({slot,id:slot+1,tier:0,level:1,extra:nextExtra(slot,0),owner:'cel',set:'blade'}))
 // A stronger single item would break the four-piece attack bonus.
 items.push({...items[0],id:5,level:2,owner:undefined,set:'storm'})
 items.push({...items[1],id:6,level:5,owner:'tiger',set:'blade'})
 expect(bestFree(items,'cel')).toBe(0)
 expect(worn(items,'cel',0)?.id).toBe(1)
 // A genuine upgrade from the same set remains worthwhile.
 items.push({...items[0],id:7,level:2,owner:undefined})
 expect(bestFree(items,'cel')).toBe(1)
 expect(worn(items,'cel',0)?.id).toBe(7)
 expect(worn(items,'tiger',1)?.id).toBe(6)
})

it('includes maximum set bonuses exactly once in squad power, stats and the battle input',()=>{
 const book={cel:start()}
 const items:Gear[]=[0,1,2,3].map(slot=>({slot,id:slot+1,tier:5,level:30,extra:slot===0?0:1,owner:'cel',set:'blade'}))
 const team=teamOf(book,['cel',null,null,null,null],items)
 expect(team[0]!.gear![1]).toBe(466)
 const input=challenge(1,team,false)
 expect(()=>validate(input)).not.toThrow()
 const unit=new Unit(team[0]!,0,0)
 expect([unit.max,unit.atk,unit.def,unit.speed]).toEqual(stats('cel',start(),equipped(items,'cel')))
 expect(strength(team)).toBeGreaterThan(strength(teamOf(book,['cel',null,null,null,null],items.map(({set,...x})=>x))))
 input.teams[0][0]!.gear![1]=501
 expect(()=>validate(input)).toThrow()
})

it('replays legacy crafting, attunement, a set order across restart and combat with saved bonuses',async()=>{
 let now=at
 const opts={name:'gear-set-history',seed:()=>48998,read:()=>null,now:()=>now,win}
 let p=progress(opts)
 await p.load()
 try{
  await p.starter();await p.summon('normal',10);await p.smithing({kind:'build'})
  await p.smithing(craft)
  now+=86400000
  await p.smithing({kind:'collect'});await p.smithing({kind:'mine'})
  const book=p.current.value!.party!.book,slots=arrange(book),hero=slots.find(Boolean)!
  await p.smithing({kind:'equip',id:1,hero})
  const before=challenge(1,teamOf(book,slots,p.current.value!.forge!.items),false)
  await p.victory(1,before)
  await p.smithing({kind:'attune',id:1,set:'blade'})
  await p.smithing({...craft,slot:1,set:'blade'})
  p.close()
  now+=10000
  p=progress(opts);await p.load()
  expect(p.current.value!.forge!.queue!.set).toBe('blade')
  const claims=await Promise.allSettled([p.smithing({kind:'collect'}),p.smithing({kind:'collect'})])
  expect(claims.filter(x=>x.status==='fulfilled')).toHaveLength(1)
  await p.smithing({kind:'equip',id:2,hero})
  const after=challenge(2,teamOf(book,slots,p.current.value!.forge!.items),false)
  expect(after.teams[0].find(u=>u?.id===before.teams[0].find(Boolean)!.id)!.gear![1]).toBe(60)
  await p.victory(2,after)
  const archive=await p.archive()
  expect((await unpack(await pack(archive),now)).copy.current).toEqual(p.current.value)
  const fake=JSON.parse(archive);fake.current.forge.items[0].set='storm'
  await expect(unpack(await pack(JSON.stringify(fake)),now)).rejects.toThrow()
 }finally{p.close()}
})
