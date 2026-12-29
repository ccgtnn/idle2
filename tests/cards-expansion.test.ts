import {describe,expect,it} from 'vitest'
import {availableCards,cards,catalog,dispatch,aims,attackTargets,heroAttackTargets,startBattle,trainingDeck,previewRoster,validateDeck,ownedSets,type Battle,type Card,type Command,type Side,type Slot,type Target,type Unit} from '../src/modules/cards/index'
import {eventText} from '../src/modules/cards/presentation'
import {planFx} from '../src/modules/cards/fx/plan'
const at=(side:Side,slot:Slot):Target=>({kind:'unit',side,slot})
const hero=(side:Side):Target=>({kind:'hero',side})
const heroIds=['ssr46','tiger','ssr09','cel','ssr23','ssr44','ssr45','ssr35','ssr48','ssr38'] as const
const newCards=cards.filter(c=>c.hero&&c.hero!=='ssr46'&&c.unlockAt)
function unit(id:string,uid:number):Unit{
 const c=catalog[id];if(c.type!=='unit')throw Error(id)
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
}
function setup(...ids:string[]){
 const b=startBattle(catalog,[ids,Array(10).fill('cultist')],{seed:14})
 b.sides[0].mana=10;b.sides[0].maxMana=10
 // Exact hand fixture even when a test wants more than four cards.
 b.sides[0].hand=ids.map(card=>({uid:b.nextId++,card}));b.sides[0].deck=Array(10).fill('ice-bead')
 return b
}
function act(b:Battle,a:Command){
 const before=JSON.stringify(b),r=dispatch(catalog,b,a)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(JSON.stringify(b)).toBe(before);return r.state
}
function cast(b:Battle,id:string,slot?:Slot,target?:Target){
 const hand=b.sides[b.active].hand.find(c=>c.card===id)!
 return act(b,{kind:'play',side:b.active,hand:hand.uid,slot,target})
}
function attack(b:Battle,slot:Slot,t:Target){return act(b,{kind:'attack',side:b.active,slot,target:t})}
function end(b:Battle){return act(b,{kind:'end',side:b.active})}
describe('V0.6 catalog and focused decks',()=>{
 it('has 36 distinct additional cards and ten independently unlocked legendary packages',()=>{
  expect(newCards).toHaveLength(36)
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  for(const id of heroIds){
   const set=ownedSets(catalog,[{id,stars:18}])[0],legend=set.hero
   expect(set.entries.length).toBe(id==='ssr46'?7:5)
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   expect(legend.rarity).toBe('legendary');expect(legend.mana).toBeGreaterThanOrEqual(6)
   expect(availableCards(catalog,[{id,stars:1}])).toHaveLength(2)
  }
  expect(ownedSets(catalog,previewRoster).reduce((n,s)=>n+s.unlocked,0)).toBe(51)
  for(const c of cards)expect(c.mana).toBeGreaterThanOrEqual(0)
 })
 it('makes every unlocked focused card reachable without duplicate legends or locked cards',()=>{
  for(const id of [...heroIds,undefined]){
   const a=trainingDeck(previewRoster,id)
   expect(a.length).toBe(30);expect(validateDeck(catalog,previewRoster,a)).toBeNull()
   expect(a).toEqual(trainingDeck(previewRoster,id))
   if(id)for(const c of availableCards(catalog,previewRoster).filter(c=>c.hero===id))expect(a).toContain(c.id)
  }
  const only=[{id:'ssr09',stars:1}] as const
  expect(trainingDeck(only,'ssr09')).toEqual(['coral-blade','ssr09','coral-blade'])
 })
 it.each(newCards.map(c=>[c.id,c] as const))('plays %s transactionally with a legal target',(_id,c:Card)=>{
  const b=setup(c.id)
  b.sides[0].board[7]=unit('cultist',100);b.sides[0].grave=['cultist','pride-scout']
  b.sides[1].board[2]=unit('cultist-guard',101)
  const target=c.aim?aims(b,0,c.aim)[0]:undefined
  const a:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target}
  const n=act(b,a)
  expect(n.sides[0].mana).toBe(10-c.mana)
  expect(n).toEqual(act(b,a))
  expect(planFx(catalog,{before:b,after:n,command:a}).commit).toBeGreaterThanOrEqual(0)
 })
})
describe('rebalance effects',()=>{
 it('Rayna can hunt once per turn and may not use the extra attack against the hero',()=>{
  let b=setup('tiger');b.sides[1].board[0]=unit('cultist',110);b.sides[1].board[1]=unit('cultist',111);b.sides[1].board[2]=unit('cultist',112)
  b=cast(b,'tiger',0);expect(b.sides[0].mana).toBe(4)
  expect(attackTargets(catalog,b,0,0)).not.toContainEqual(hero(1))
  b=attack(b,0,at(1,0));expect(b.sides[0].board[0]?.attack).toBe(7)
  expect(b.sides[0].board[0]?.followupUsed).toBe(true);expect(attackTargets(catalog,b,0,0)).toEqual([at(1,1),at(1,2)])
  b=attack(b,0,at(1,1));expect(b.sides[0].board[0]?.attack).toBe(7);expect(attackTargets(catalog,b,0,0)).toEqual([])
  b=end(end(b));expect(b.sides[0].board[0]?.followupUsed).toBe(false)
  b=attack(b,0,at(1,2));expect(b.sides[0].board[0]?.attack).toBe(9)
 })
 it('Estel equips an actual weapon and protects allies; armor is not health',()=>{
  let b=setup('coral-blade','tide-renewal','tide-ward');b.sides[0].health=19
  b=cast(b,'coral-blade');expect(b.sides[0].weapon).toMatchObject({id:'coral-blade',attack:2,durability:2})
  expect(heroAttackTargets(catalog,b,0)).toContainEqual(hero(1))
  b=act(b,{kind:'heroAttack',side:0,target:hero(1)});expect(b.sides[1].health).toBe(22);expect(b.sides[0].weapon?.durability).toBe(1)
  b=cast(b,'tide-renewal',undefined,hero(0));expect(b.sides[0].health).toBe(22);expect(b.sides[0].armor).toBe(1)
  b=cast(b,'tide-ward',undefined,hero(0));expect(b.sides[0].armor).toBe(5);expect(b.sides[0].health).toBe(22)
  b=end(end(b));b=act(b,{kind:'heroAttack',side:0,target:hero(1)});expect(b.sides[0].weapon).toBeNull()
 })
 it('Estel gains temporary duel attack, armor and a card after a kill',()=>{
  let b=setup('ssr09');b.sides[1].board[0]=unit('cultist-guard',120)
  b=cast(b,'ssr09',0);b=attack(b,0,at(1,0))
  expect(b.sides[1].board[0]).toBeNull();expect(b.sides[0].board[0]).toMatchObject({tempAttack:2,armor:2,health:4})
  expect(b.sides[0].hand).toHaveLength(1)
 })
 it('copies without removing an enemy hand card, copies before returning and does not leak enemy copies',()=>{
  const b=setup('cel');b.sides[1].board[4]=unit('frost-lord',130)
  const before=b.sides[1].hand.length,n=cast(b,'cel',0,at(1,4))
  expect(n.sides[0].hand.map(h=>h.card)).toContain('frost-lord')
  expect(n.sides[1].hand.length).toBe(before+1);expect(n.sides[1].board[4]).toBeNull()
  const after=end(n);expect(after.sides[0].hand).toHaveLength(2);expect(after.sides[1].hand.length).toBe(before+2)
  expect(eventText(catalog,n,after,{type:'copy',side:1,card:'ssr44'})).toBe('Орден копирует карту')
  const capped=setup('stolen-scroll');for(let i=0;i<12;i++)capped.sides[0].hand.push({uid:capped.nextId++,card:'ice-bead'})
  const full=cast(capped,'stolen-scroll');expect(full.events.some(e=>e.type==='copy')).toBe(false)
 })
 it('Flora creates no more than eight units, respects mana cap and buffs at ten',()=>{
  let b=setup('ssr23');b.sides[0].maxMana=9
  for(const i of [1,2,3,4,5,6] as const)b.sides[0].board[i]=unit('cultist',140+i)
  b=cast(b,'ssr23',0);expect(b.sides[0].maxMana).toBe(10)
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(8)
  expect(b.sides[0].board[7]?.card).toBe('spring-sprout')
  b=end(b);expect(b.sides[0].board[7]).toMatchObject({attack:2,health:3,maxHealth:3})
  expect(b.sides[0].board[0]).toMatchObject({attack:4,health:6})
 })
 it('fire spells trigger fire units, unrelated spells do not; the legend damage is enemy-only',()=>{
  let b=setup('ssr44','fire-spark','ice-bead')
  b.sides[0].board[7]=unit('flame-elemental',150);b.sides[1].board[0]=unit('cultist-guard',151);b.sides[1].board[1]=unit('cultist',152)
  b=cast(b,'ssr44',0);expect(b.sides[1].board[1]).toBeNull();expect(b.sides[1].board[0]?.health).toBe(3);expect(b.sides[0].board[7]?.health).toBe(3)
  b=cast(b,'ice-bead',undefined,at(1,0));expect(b.sides[0].board[7]?.attack).toBe(3);expect(b.sides[1].health).toBe(24)
  b=cast(b,'fire-spark',undefined,at(1,0));expect(b.sides[1].board[0]).toBeNull();expect(b.sides[0].board[7]?.attack).toBe(4);expect(b.sides[1].health).toBe(23)
 })
 it('Onyx revives real cards without replaying deploy, and excludes tokens',()=>{
  let b=setup('ssr45');b.sides[0].grave=['spring-sprout','ravenling','ssr23','shadow-raven','cultist']
  b=cast(b,'ssr45',0);expect(b.sides[0].board.filter(Boolean)).toHaveLength(3)
  expect(b.sides[0].board.some(u=>u?.card==='spring-sprout'||u?.card==='ravenling')).toBe(false)
  b=end(b);expect(b.sides[0].board.filter(Boolean).length).toBeLessThanOrEqual(4)
  expect(b.sides[0].grave).toContain('spring-sprout')
 })
 it('simultaneous death triggers are processed once after slots clear',()=>{
  let b=setup('fire-wave')
  b.sides[1].board[0]=unit('grave-keeper',160);b.sides[1].board[1]=unit('shadow-raven',161)
  const hand=b.sides[1].hand.length
  b=cast(b,'fire-wave',undefined,{kind:'row',side:1,row:0})
  expect(b.sides[1].board[0]?.card).toBe('ravenling');expect(b.sides[1].board[1]).toBeNull()
  expect(b.sides[1].hand.length).toBe(hand+1)
  expect(b.events.filter(e=>e.type==='death')).toHaveLength(2)
 })
 it('validates ally targets and untargeted cards before touching state',()=>{
  const b=setup('predator-leap','life-seed')
  b.sides[0].board[0]=unit('pride-scout',170);b.sides[1].board[0]=unit('cultist',171)
  expect(aims(b,0,'allyUnit')).toEqual([at(0,0)])
  for(const a of [
   {kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:at(1,0)},
   {kind:'play',side:0,hand:b.sides[0].hand[1].uid,target:at(0,0)},
   {kind:'play',side:0,hand:b.sides[0].hand[1].uid,slot:2}
  ] as Command[]){const r=dispatch(catalog,b,a);expect(r.ok).toBe(false);expect(r.state).toBe(b)}
 })
})

describe('V0.6 paired archetypes',()=>{
 it('Sol freezes both enemy rows without direct damage; its own end trigger punishes frozen enemies',()=>{
  let b=setup('ssr35')
  b.sides[1].board[0]=unit('cultist-guard',201);b.sides[1].board[7]=unit('tiger',202)
  b.sides[0].board[7]=unit('cultist',203)
  b=cast(b,'ssr35',0)
  expect(b.events.filter(e=>e.type==='damage')).toHaveLength(0)
  expect(b.sides[1].board[0]?.frozenUntil).toBe(1);expect(b.sides[1].board[7]?.frozenUntil).toBe(1)
  expect(b.sides[0].board[7]?.frozenUntil).toBe(0)
  b=end(b);expect(b.sides[1].board[0]).toMatchObject({health:3,armor:0})
  expect(b.sides[1].board[7]?.health).toBe(4);expect(b.sides[0].board[7]?.health).toBe(2)
  expect(attackTargets(catalog,b,1,7)).toEqual([])
  b=end(b);expect(b.sides[1].board[7]?.frozenUntil).toBe(0)
  b=end(b);expect(b.sides[1].board[7]?.health).toBe(4)
 })
 it('polar current freezes only the chosen row and deep shatter scales per target',()=>{
  let b=setup('polar-current','deep-shatter')
  b.sides[1].board[0]=unit('tiger',201);b.sides[1].board[4]=unit('tiger',202)
  b=cast(b,'polar-current',undefined,{kind:'row',side:1,row:0})
  expect(b.sides[1].board[0]?.frozenUntil).toBe(1);expect(b.sides[1].board[4]?.frozenUntil).toBe(0)
  b=cast(b,'deep-shatter');expect(b.sides[1].board[0]?.health).toBe(2);expect(b.sides[1].board[4]?.health).toBe(5)
 })
 it('Tessa removes enemy armor before dealing damage, and only reacts to a fire spell',()=>{
  let b=setup('ssr48','ice-bead','fire-spark')
  b.sides[0].board[7]=unit('cultist-guard',201);b.sides[1].board[0]=unit('cultist-guard',202)
  b.sides[1].board[0]!.armor=6;b.sides[1].board[7]=unit('tiger',203)
  b.sides[1].armor=4
  b=cast(b,'ssr48',0)
  expect(b.events.find(e=>e.type==='armorLoss')).toMatchObject({amount:6,target:at(1,0)})
  expect(b.sides[1].board[0]).toMatchObject({health:2,armor:0})
  expect(b.sides[0].board[7]?.armor).toBe(1);expect(b.sides[1].armor).toBe(4)
  b=cast(b,'ice-bead',undefined,at(1,7));expect(b.sides[1].board[7]?.health).toBe(4)
  b=cast(b,'fire-spark',undefined,at(1,0));expect(b.sides[1].board[0]).toBeNull();expect(b.sides[1].board[7]?.health).toBe(2)
 })
 it('Fibi marks distinct enemy hand copies; original cards do not trigger copy listeners, copies do',()=>{
  let b=setup('ssr38','ice-bead','cultist')
  b.sides[0].board[7]=unit('stolen-echo',201)
  b.sides[1].hand=[{uid:300,card:'cultist'},{uid:301,card:'magma-hammer'}]
  b.sides[1].board[0]=unit('tiger',202)
  b=cast(b,'ssr38',0)
  expect(b.sides[1].hand).toEqual([{uid:300,card:'cultist'},{uid:301,card:'magma-hammer'}])
  const copies=b.sides[0].hand.filter(h=>h.copied)
  expect(copies.map(h=>h.card).sort()).toEqual(['cultist','magma-hammer'])
  b=cast(b,'cultist',1);expect(b.sides[0].board[0]?.attack).toBe(4)
  b=act(b,{kind:'play',side:0,hand:copies.find(h=>h.card==='cultist')!.uid,slot:2})
  expect(b.sides[0].board[0]).toMatchObject({attack:5,health:6})
  expect(b.sides[0].board[7]).toMatchObject({attack:3,health:4})
  expect(b.events.filter(e=>e.type==='draw')).toHaveLength(1)
  b=end(end(b));b=act(b,{kind:'play',side:0,hand:copies.find(h=>h.card==='magma-hammer')!.uid})
  expect(b.sides[0].weapon?.id).toBe('magma-hammer');expect(b.sides[0].board[0]?.attack).toBe(6)
 })
 it('copies from a deck without removing cards, respects capacity, and copy listeners do not trigger themselves on entry',()=>{
  let b=setup('pilfer-dust');b.sides[1].deck=['stolen-echo'];b.sides[0].board[7]=unit('ssr38',201)
  b=cast(b,'pilfer-dust');expect(b.sides[1].deck).toEqual(['stolen-echo'])
  const copy=b.sides[0].hand.find(h=>h.copied)!
  b=act(b,{kind:'play',side:0,hand:copy.uid,slot:1})
  expect(b.sides[0].board[1]).toMatchObject({attack:2,health:3})
  expect(b.sides[0].board[7]?.attack).toBe(5)
  let full=setup('mirror-pocket');full.sides[0].hand.push(...Array.from({length:9},()=>({uid:full.nextId++,card:'cultist'})))
  full=cast(full,'mirror-pocket')
  expect(full.sides[0].hand).toHaveLength(10);expect(full.events.filter(e=>e.type==='copy')).toHaveLength(1)
 })
})
