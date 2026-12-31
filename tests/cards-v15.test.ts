import {describe,it,expect} from 'vitest'
import {catalog,dispatch,startBattle,ownedSets,availableCards,validateDeck,trainingDeck,previewRoster,pairedHero,aims,type Battle,type Side,type Slot,type Target,type Unit,type Command,type Catalog,type UnitCard} from '../src/modules/cards/index'
import {v15Cards,v15Ids} from '../src/modules/cards/hero-sets-v15'
import {planFx} from '../src/modules/cards/fx/plan'
const at=(side:Side,slot:Slot):Target=>({kind:'unit',side,slot})
const hero=(side:Side):Target=>({kind:'hero',side})
const row=(side:Side,n:0|1):Target=>({kind:'row',side,row:n})
function unit(id:string,uid:number,extra:Partial<Unit>={}):Unit{
 const c=catalog[id] as UnitCard
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...extra}
}
function fixture(...ids:string[]):Battle{
 const b=startBattle(catalog,[ids,Array(20).fill('cultist')],{seed:15})
 b.sides[0].mana=30;b.sides[0].maxMana=10
 b.sides[0].hand=ids.map(card=>({uid:b.nextId++,card}))
 b.sides[0].deck=Array(15).fill('ice-bead')
 return b
}
function act(b:Battle,a:Command,c:Catalog=catalog){
 const previous=JSON.stringify(b),r=dispatch(c,b,a)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(JSON.stringify(b)).toBe(previous)
 expect(dispatch(c,b,a)).toEqual(r)
 return r.state
}
function cast(b:Battle,id:string,slot?:Slot,target?:Target,c:Catalog=catalog){
 return act(b,{kind:'play',side:b.active,hand:b.sides[b.active].hand.find(h=>h.card===id)!.uid,slot,target},c)
}
const end=(b:Battle)=>act(b,{kind:'end',side:b.active})
describe('V0.15 collection',()=>{
 it('has eight disjoint SSR packages and 40 unique collectible cards',()=>{
  expect(v15Cards).toHaveLength(40);expect(new Set(v15Cards.map(c=>c.art)).size).toBe(40)
  for(const id of v15Ids){
   const roster=[{id,stars:4}],s=ownedSets(catalog,roster)[0]
   expect(s.entries.slice(0,5).map(e=>e.card.unlockAt)).toEqual([0,1,2,3,4])
   expect(availableCards(catalog,roster)).toHaveLength(5)
   expect(s.hero.rarity).toBe('legendary');expect(s.hero.mana).toBeGreaterThanOrEqual(6)
   expect(availableCards(catalog,[{id,stars:1}])).toHaveLength(2)
   const solo=trainingDeck(roster,id)
   expect(solo).toHaveLength(9);expect(validateDeck(catalog,roster,solo)).toBeNull()
   const pair=trainingDeck(previewRoster,id,undefined,true)
   for(const c of v15Cards.filter(c=>c.hero===id||c.hero===pairedHero(id)))expect(pair).toContain(c.id)
  }
 })
 it.each(v15Cards.map(c=>[c.id,c] as const))('plays %s without its partner, preserving deterministic state',(_id,c)=>{
  const b=fixture(c.id)
  b.sides[0].board[7]=unit('cultist',100,{health:1,maxHealth:3})
  b.sides[0].health=12
  b.sides[1].board[2]=unit('cultist-guard',101)
  const a:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target:c.aim?aims(b,0,c.aim)[0]:undefined}
  const n=act(b,a)
  expect(n.sides[0].mana).toBe(30-c.mana)
  expect(planFx(catalog,{before:b,after:n,command:a}).commit).toBeGreaterThanOrEqual(0)
 })
})
describe('Shared weapon, swarm, restoration and resonance effects',()=>{
 it('Vesta equips weapon without owning support; attack uses durability and only living listeners react',()=>{
  let b=fixture('ssr01','shooting-post','sharpen-arrow','sniper-shot')
  b.sides[1].board[0]=unit('tiger',100,{health:12,maxHealth:12})
  b=cast(b,'ssr01',0);expect(b.sides[0].weapon).toMatchObject({id:'vesta-bow',attack:3,durability:2})
  b=cast(b,'shooting-post',1)
  const hand=b.sides[0].hand.find(h=>h.card==='sharpen-arrow')!
  const n=act(b,{kind:'play',side:0,hand:hand.uid})
  expect(n.sides[0].weapon?.attack).toBe(4)
  expect(planFx(catalog,{before:b,after:n,command:{kind:'play',side:0,hand:hand.uid}}).cues).toContainEqual(expect.objectContaining({at:'weapon-0',kind:'buff'}))
  b=act(n,{kind:'heroAttack',side:0,target:hero(1)})
  expect(b.sides[0].weapon?.durability).toBe(1);expect(b.sides[0].board[1]?.attack).toBe(3)
  expect(b.sides[1].board[0]?.health).toBe(10);expect(b.sides[1].health).toBe(20)
  expect(dispatch(catalog,b,{kind:'heroAttack',side:0,target:hero(1)}).ok).toBe(false)
  b=cast(b,'sniper-shot',undefined,at(1,0));expect(b.sides[1].board[0]?.health).toBe(4)
  b=end(end(b));b=act(b,{kind:'heroAttack',side:0,target:hero(1)})
  expect(b.sides[0].weapon).toBeNull();expect(b.sides[0].board[1]?.attack).toBe(4)
  expect(b.events.some(e=>e.type==='weaponBreak')).toBe(true)
 })
 it('Ruta equips and repairs a real weapon; second weapon replaces rather than stacking',()=>{
  let b=fixture('ssr04','impact-brace','ruta-hammer')
  b=cast(b,'ssr04',0);expect(b.sides[0].armor).toBe(3)
  b=cast(b,'impact-brace');expect(b.sides[0].weapon?.durability).toBe(4);expect(b.sides[0].armor).toBe(5)
  b=cast(b,'ruta-hammer');expect(b.sides[0].weapon?.durability).toBe(3)
  b=act(b,{kind:'heroAttack',side:0,target:hero(1)});expect(b.sides[0].armor).toBe(7)
  let empty=fixture('impact-brace');empty=cast(empty,'impact-brace')
  expect(empty.sides[0].weapon).toBeNull();expect(empty.sides[0].armor).toBe(2)
 })
 it('swarm uses real board slots, caps damage and never counts enemy units',()=>{
  let b=fixture('wing-scouts','wing-dive','ssr03','sky-formation')
  b.sides[1].board[0]=unit('tiger',100,{health:20,maxHealth:20})
  b.sides[1].board[1]=unit('tiger',101)
  b=cast(b,'wing-scouts');expect(b.sides[0].board.filter(Boolean)).toHaveLength(2)
  b=cast(b,'wing-dive',undefined,at(1,0));expect(b.sides[1].board[0]?.health).toBe(17)
  b=cast(b,'ssr03',7);expect(b.sides[0].board.filter(Boolean)).toHaveLength(6)
  b=cast(b,'sky-formation');expect(b.sides[0].board.filter(Boolean)).toHaveLength(7)
  expect(b.sides[0].board[0]).toMatchObject({attack:2,health:2})
  b=end(b);expect(b.sides[0].board[0]?.attack).toBe(3);expect(b.sides[0].board[7]?.attack).toBe(5)
  let full=fixture('ssr03','sky-formation','feather-storm')
  for(let j=0;j<7;j++)full.sides[0].board[j]=unit('wind-scout',300+j)
  full=cast(full,'ssr03',7);expect(full.sides[0].board.filter(Boolean)).toHaveLength(8)
  full=cast(full,'sky-formation');expect(full.sides[0].board.filter(Boolean)).toHaveLength(8)
  full.sides[1].board[0]=unit('tiger',800,{health:20,maxHealth:20});full.sides[1].board[4]=unit('tiger',801,{health:20,maxHealth:20})
  full=cast(full,'feather-storm',undefined,row(1,0));expect(full.sides[1].board[0]?.health).toBe(16);expect(full.sides[1].board[4]?.health).toBe(20)
 })
 it('restoration reacts once per actually healed friendly character, never at full health or enemy healing',()=>{
  let b=fixture('ssr24','ssr22','lotus-elixir','lotus-renewal')
  b.sides[0].health=15;b.sides[0].board[3]=unit('tiger',90,{health:3})
  b.sides[1].board[0]=unit('tiger',100,{health:15,maxHealth:15})
  b=cast(b,'ssr24',0);expect(b.sides[0].health).toBe(18)
  expect(b.sides[0].board[0]).toMatchObject({attack:6,health:8,maxHealth:8})
  b=cast(b,'ssr22',1);expect(b.sides[0].health).toBe(23)
  expect(b.sides[0].board[0]?.attack).toBe(7)
  expect(b.sides[1].board[0]?.health).toBe(14)
  b=cast(b,'lotus-elixir',undefined,at(0,3));expect(b.sides[0].board[0]?.attack).toBe(7)
  b.sides[0].board[3]!.health=4
  b=cast(b,'lotus-renewal');expect(b.sides[0].board[0]?.attack).toBe(9);expect(b.sides[1].board[0]?.health).toBe(12)
  b=end(b);b.sides[1].health=15;b.sides[1].mana=2
  b=act(b,{kind:'heroPower',side:1,target:hero(1)})
  expect(b.sides[0].board[0]?.attack).toBe(9)
 })
 it('healing reaction is non-reentrant even with a future effect that heals again',()=>{
  const c:Catalog={...catalog,ssr24:{...catalog.ssr24,type:'unit',abilities:[{on:'allyHealed',effect:{kind:'heal',hero:true,amount:1}}]} as UnitCard}
  let b=fixture('ssr24','lotus-elixir');b.sides[0].health=10
  b=cast(b,'ssr24',0,undefined,c);b=cast(b,'lotus-elixir',undefined,hero(0),c)
  expect(b.sides[0].health).toBe(14)
 })
 it('resonance counts actual spells only, includes itself, resets on next own turn and caps',()=>{
  let b=fixture('echo-note','sonic-wave','vesta-bow','ssr13','storm-pulse','chain-spark')
  b.sides[1].board[0]=unit('tiger',100,{health:30,maxHealth:30})
  b.sides[1].board[4]=unit('tiger',101,{health:30,maxHealth:30})
  const rejected=dispatch(catalog,b,{kind:'play',side:0,hand:b.sides[0].hand.find(h=>h.card==='sonic-wave')!.uid});expect(rejected.ok).toBe(false);expect(b.sides[0].spellsThisTurn).toBe(0)
  b=cast(b,'echo-note');expect(b.sides[0].spellsThisTurn).toBe(1)
  b=cast(b,'vesta-bow');expect(b.sides[0].spellsThisTurn).toBe(1)
  b=cast(b,'ssr13',0);expect(b.sides[0].spellsThisTurn).toBe(1)
  b=cast(b,'sonic-wave',undefined,at(1,0));expect(b.sides[0].spellsThisTurn).toBe(2)
  expect(b.sides[1].board[0]?.health).toBe(26);expect(b.sides[1].board[4]?.health).toBe(29)
  b=cast(b,'chain-spark',undefined,row(1,1));expect(b.sides[1].board[0]?.health).toBe(25);expect(b.sides[1].board[4]?.health).toBe(25)
  b.sides[0].spellsThisTurn=99
  b=cast(b,'storm-pulse');expect(b.sides[1].board[0]?.health).toBe(20)
  b=end(end(b));expect(b.sides[0].spellsThisTurn).toBe(0)
 })
})
