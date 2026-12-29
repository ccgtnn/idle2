import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {relicFor} from '../src/core/relics'
import {castIds} from '../src/core/cast'
import {advance,changeRelic,duplicate,start,validate as validateHero,type Progress} from '../src/modules/heroes'
import {Fight,setup,example,validate} from '../src/modules/battle'
import {cast} from '../src/modules/battle/skills'
import {progress} from '../src/apps/progress/session'
import {challenge,win} from '../src/apps/game/expedition/river'
import {arrange,teamOf} from '../src/apps/game/expedition/formation'
import {pack,unpack} from '../src/apps/game/archive'
import {save} from '../src/modules/special'
const stage:Progress={level:1,stars:5,breaks:[]}
const supports=castIds.filter(id=>relicFor(id))
const battle=(id:number,on:boolean)=>{
 const p={...setup(),teams:[[{
  id,level:1,stars:5,...(on?{relic:1 as const}:{})
 }],example([70],10)] as ReturnType<typeof setup>['teams']}
 return new Fight(p,true)
}
it('offers five unique relics; awakening once and toggling preserve growth',()=>{
 expect(supports).toEqual(['ssr01','cel','ssr21','ssr31','ssr41'])
 for(const id of supports){
  const four={level:80,stars:4,breaks:[10,20,30,40,50,60,70]}
  validateHero(id,four)
  expect(()=>changeRelic(id,four,'awaken')).toThrow()
  expect(()=>validateHero(id,{...four,relic:'stored'})).toThrow()
  expect(changeRelic(id,duplicate(id,four).hero,'awaken').relic).toBe('equipped')
  expect(changeRelic(id,{...stage,stars:18},'awaken').relic).toBe('equipped')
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
it('rejects invalid artifact inputs; only supported heroines at the required stars',()=>{
 const p=battle(0,true).input,u=p.teams[0][0]!
 for(const invalid of [{...u,id:1},{...u,id:70},{...u,level:80,stars:4},{...u,relic:2}]){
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
 // Synthetic rewards and deterministic featured draws exercise the actual receipt chain.
 const id='ssr01',seed=8533
 const opts={name:'personal-relic',read:()=>null,now:()=>at,seed:()=>seed,win}
 let p=progress(opts)
 const session=await p.load()
 const rows=save([],at,{kind:'training',strength:false,pushups:62500,squats:0,abs:0})
 expect(await session.persist(rows)).toBe('')
 for(let i=0;i<20;i++){
  await p.summon(id,1)
  if(p.current.value!.party!.book[id]?.stars===4)await expect(p.relic(id,'awaken')).rejects.toThrow()
 }
 expect(p.current.value!.party!.book[id]).toMatchObject({stars:5,level:1})
 const input=()=>teamOf(p.current.value!.party!.book,arrange(p.current.value!.party!.book))
 await p.victory(1,challenge(1,input(),false))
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
