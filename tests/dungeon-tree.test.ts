import {layout} from '../src/modules/dungeon/floors'
import {expect,it} from 'vitest'
import {balance,editTree,experience,quote,skills,spent,talent,type Edit} from '../src/modules/dungeon/tree'
import {begin,advance,choose,draft,equip,tick,cast,resolveWave} from '../src/modules/dungeon/battle'
import {blades,evasion} from '../src/modules/dungeon/strikes'
import {initial,enter,checkpoint,decode,encode} from '../src/modules/dungeon/progress'
import {rerollable} from '../src/modules/dungeon/fortune'
import {ageSeries,seriesTime} from '../src/modules/dungeon/series'
import {initialGame} from '../src/apps/progress/settle'
import {projection,dungeonOperation} from '../src/apps/game/dungeon'
import {floorGems,fieldWave} from '../src/modules/dungeon/depths'
const t=1797997320000
const edit=(p:Parameters<typeof quote>[0],index:number,reset=false,fee=0):Edit=>({kind:'tree',index,reset,fee,expected:quote(p)})
it('retains legacy XP and debits exactly the quoted wallet cost only once',()=>{
 const game=initialGame([],1)
 game.wallet={crystals:400}
 game.dungeon={base:encode({...initial(t),xp:1200}),key:'',awardDay:'2026-01-01',awards:[]}
 const current=()=>projection(game,t)
 const apply=(e:Edit)=>dungeonOperation(game,e,t,'id')
 for(const i of [0,0,8])apply(edit(current(),i))
 expect(balance(current())).toBe(1000)
 const req=edit(current(),0,true,100)
 expect(()=>apply({...req,fee:0})).toThrow()
 expect(apply(req).cost).toEqual({crystals:100})
 expect(()=>apply(req)).toThrow()
 expect(current().build).toEqual({decay:1})
 expect(current().crystals).toBe(300)
 expect(balance(current())).toBe(1150)
 apply(edit(current(),-1,true,300))
 expect(current().crystals).toBe(0)
 expect(balance(current())).toBe(1200)
 apply(edit(current(),0))
 expect(()=>apply(edit(current(),0,true,100))).toThrow()
 expect(spent(current().build)).toBe(50)
})
it('honours all level costs, rejects invalid upgrades and allows free lab resets',()=>{
 let p:ReturnType<typeof initial>={...initial(t),xp:1000000}
 for(let i=0;i<skills.length;i++){
  for(let j=0;j<10;j++)p=editTree(p,edit(p,i))
  expect(()=>editTree(p,edit(p,i))).toThrow()
 }
 expect(spent(p.build)).toBe(36*18850)
 expect(editTree(p,edit(p,-1,true),true)).toMatchObject({build:{},xp:1000000,crystals:1000})
 expect(()=>editTree(initial(t),edit(initial(t),0))).toThrow()
 expect(()=>editTree(enter(initial(t),t,'solo',1,0),edit({},0))).toThrow()
})
it('pays repeat XP, one first-clear bonus and triple boss XP, no skipped floors',()=>{
 const first=experience({},9,9)
 expect(first.xp).toBe(20)
 expect(experience(first,9,9).xp).toBe(35)
 expect(experience({build:{xp:10}},10,10).xp).toBe(24)
 const p=enter({...initial(t),best:11},t,'solo',11,0,true,true,true)
 const run=p.run!
 const done=checkpoint(p,{...run,fight:{...run.fight,round:11,hp:0}},t)
 expect(done.xp).toBe(16)
 expect(done.cleared).toEqual([10])
 expect(checkpoint(done,run,t)).toBe(done)
})
it('at least one sword lands, accuracy counters evasion, magic bypasses it',()=>{
 let avoided=0
 for(let seed=1;seed<80;seed++){
  const f=equip(begin(89,'cel',seed),{})
  const result=blades(f,3,4)
  expect(result.base).toBeGreaterThanOrEqual(4)
  expect(result).toEqual(blades(f,3,4))
  avoided+=result.dodged
  expect(evasion({...f,build:{aim:10}})).toBe(0)
  expect(cast({...f,charge:9}).enemy).toBe(f.enemy-24)
 }
 expect(avoided).toBeGreaterThan(0)
})
it('applies the series, time stop and revival once per run',()=>{
 const f=equip(begin(),{start:10,time:10,armor:10,life:10})
 expect(seriesTime(f)).toBe(4000)
 ageSeries(f,3999)
 expect(f.level).toBe(10)
 const a=resolveWave(f,{before:[],removed:[],five:true})
 expect(a.freeze).toBe(2000)
 const saved=tick({...a,hp:1,armor:0,freeze:0},7000)
 expect(saved.hp).toBe(48)
 const next=advance({...saved,enemy:0})
 expect(next.revived).toBe(true)
 expect(tick({...next,hp:1,armor:0},6200).hp).toBe(0)
})
it('requires two distinct choices after unlocking the talent and preserves them on reload',()=>{
 const b={reroll:10,choice:10}
 const p=enter({...initial(t),xp:50000,build:b},t,'solo',1,0,true,true,true)
 let f=p.run!.fight
 for(let i=0;i<4;i++)f=advance({...f,enemy:0})
 f={...f,enemy:0}
 expect(rerollable(f)).toBe(true)
 f={...f,rerolled:true}
 expect(rerollable(f)).toBe(false)
 const cards=draft(f)
 const chosen=choose(f,cards[0].id)
 const one=decode(encode(checkpoint(p,{fight:chosen,board:layout(4,47,43)},t))).run!.fight
 expect(draft(one)).toHaveLength(cards.length-1)
 expect(choose(one,cards[0].id)).toBe(one)
 expect(advance(one)).toBe(one)
 const two=choose(one,cards[1].id)
 expect(advance(two).round).toBe(5)
})
it('grants a second rim and preserves it across saves',()=>{
 const b={ore:10,gold:10}
 expect(talent(b,4)).toBe(true)
 const p=enter({...initial(t),xp:50000,build:b},t,'solo',1,0,true,true,true)
 const d=decode(encode(p)).run!.fight.depths!
 const w={before:Array.from({length:25},(_,id)=>({id,kind:1})),blasts:[d.rim,d.second!],origins:[],removed:[],after:[],rocks:[],fired:[]}
 const hit=fieldWave(d,w,'solo',0).depths
 expect(floorGems(hit,0,b)).toBe(3)
})
