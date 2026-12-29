import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {relicFor,relicLevel} from '../src/core/relics'
import {castIds} from '../src/core/cast'
import {advance,changeRelic,duplicate,start,validate as validateHero,type Progress} from '../src/modules/heroes'
import {Fight,setup,example,validate} from '../src/modules/battle'
import {cast} from '../src/modules/battle/skills'
import {progress} from '../src/apps/progress/session'
import {challenge,win} from '../src/apps/game/expedition/river'
import {arrange,teamOf} from '../src/apps/game/expedition/formation'
import {pack,unpack} from '../src/apps/game/archive'
import {save} from '../src/modules/special'
import {recruit,type Party} from '../src/apps/progress/recruit'
import type {Wallet} from '../src/modules/inventory/wallet'
const stage:Progress={level:20,stars:1,breaks:[10]}
const supports=castIds.filter(id=>relicFor(id))
const battle=(id:number,on:boolean)=>{
 const p={...setup(),teams:[[{
  id,level:relicLevel,stars:1,...(on?{relic:1 as const}:{})
 }],example([70],35)] as ReturnType<typeof setup>['teams']}
 return new Fight(p,true)
}
it('offers five unique relics; awakening once and toggling preserve growth',()=>{
 expect(supports).toEqual(['ssr01','cel','ssr21','ssr31','ssr41'])
 for(const id of supports){
  expect(()=>changeRelic(id,start(),'awaken')).toThrow()
  expect(()=>changeRelic(id,stage,'equip')).toThrow()
  const p=changeRelic(id,stage,'awaken')
  expect(p.relic).toBe('equipped')
  expect(()=>changeRelic(id,p,'awaken')).toThrow()
  expect(advance(id,p).relic).toBe('equipped')
  expect(duplicate(id,p).hero.relic).toBe('equipped')
  const stored=changeRelic(id,p,'remove')
  expect(stored.relic).toBe('stored')
  expect(()=>changeRelic(id,stored,'remove')).toThrow()
  expect(changeRelic(id,stored,'equip')).toEqual(p)
  expect(()=>validateHero(id,{...start(),relic:'equipped'})).toThrow()
 }
 expect(()=>changeRelic('tiger',stage,'awaken')).toThrow()
 expect(battle(0,true).units[0].atk).toBe(battle(0,false).units[0].atk)
})
it('rejects invalid artifact inputs; only supported heroines at the required level',()=>{
 const p=battle(0,true).input,u=p.teams[0][0]!
 for(const invalid of [{...u,id:1},{...u,id:70},{...u,level:19},{...u,relic:2}]){
  expect(()=>validate({...p,teams:[[invalid],p.teams[1]]} as typeof p)).toThrow()
 }
})
it('applies the five effects in battle, including the original cap and unchanged basic control',()=>{
 for(const on of [false,true]){
  let f=battle(20,on),[a,e]=f.units
  cast(f,a,2,[e]);expect(a.mem.pot/a.atk).toBeCloseTo(on?1.2:.9)
  for(let i=0;i<5;i++)cast(f,a,2,[e])
  expect(a.mem.pot).toBe(3*a.atk)
  f=battle(30,on);[a,e]=f.units
  cast(f,a,1,[e]);expect(a.shields/a.max).toBeCloseTo(on?.28:.2,2)
  f=battle(40,on);[a,e]=f.units
  cast(f,a,1,[e]);expect(e.effects.get('stun')?.end).toBe(10)
  f=battle(40,on);[a,e]=f.units;cast(f,a,3,[e]);expect(e.effects.get('stun')?.end).toBe(on?20:15)
 }
 const damage=(id:number,on:boolean,charged:boolean)=>{
  const f=battle(id,on),[a,e]=f.units
  if(id===0)f.t=charged?80:0
  if(id===10&&charged)cast(f,a,1,[e])
  cast(f,a,id===0?3:2,[e]);f.settle()
  return a.stats.damage
 }
 for(const id of [0,10]){
  expect(damage(id,true,true)).toBeGreaterThan(damage(id,false,true))
  expect(damage(id,true,false)).toBe(damage(id,false,false))
 }
 // Copied skills must not gain the original owner's personal enhancement.
 const f=battle(41,false),[a,e]=f.units
 cast(f,a,3,[e],40,1)
 expect(e.effects.get('stun')?.end).toBe(15)
})
it('replays relic awakening and historical campaign loadouts through restart and backup, rejects tampering',async()=>{
 const at=1797997320000
 // Find a deterministic seed with a supported SSR in an ordinary 10-pull.
 let seed=0,hero:typeof supports[number]|undefined
 for(;seed<500;seed++){
  const draft:{wallet:Wallet,party?:Party}={wallet:{ticket_normal:10}}
  recruit(draft,'normal',10,at,seed)
  hero=supports.find(id=>draft.party?.book[id])
  if(hero)break
 }
 expect(hero).toBeDefined()
 const id=hero!
 const opts={name:'personal-relic',read:()=>null,now:()=>at,seed:()=>seed,win}
 let p=progress(opts)
 const session=await p.load()
 await p.starter();await p.summon('normal',10)
 await expect(p.relic(id,'awaken')).rejects.toThrow()
 // Regular real-life reward supplies the essence for the first breakthrough.
 let rows=p.current.value!.rows
 for(let day=3;day>=0;day--)rows=save(rows,at-day*86400000,{kind:'training',strength:true,pushups:0,squats:0,abs:0})
 expect(await session.persist(rows)).toBe('')
 const input=()=>teamOf(p.current.value!.party!.book,arrange(p.current.value!.party!.book))
 await p.victory(1,challenge(1,input(),false))
 while(p.current.value!.party!.book[id]!.level<relicLevel){
  await p.improve(id,1)
 }
 const wallet=structuredClone(p.current.value!.wallet)
 const before=input()
 await p.relic(id,'awaken')
 expect(p.current.value!.wallet).toEqual(wallet)
 expect(input().find(u=>u?.id===castIds.indexOf(id))?.relic).toBe(1)
 await expect(p.victory(2,challenge(2,before,false))).rejects.toThrow()
 await p.victory(2,challenge(2,input(),false))
 await p.relic(id,'remove')
 p.close();p=progress(opts);await p.load()
 expect(p.current.value!.party!.book[id]!.relic).toBe('stored')
 await p.relic(id,'equip')
 const text=await p.archive()
 expect((await unpack(await pack(text),at)).copy.current).toEqual(p.current.value)
 const fake=JSON.parse(text);fake.current.party.book[id].relic='stored'
 await expect(unpack(await pack(JSON.stringify(fake)),at)).rejects.toThrow()
 p.close()
})
